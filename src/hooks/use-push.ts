'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

/** Convert a base64url VAPID key to the Uint8Array the PushManager expects. */
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

/**
 * Registers the service worker and manages the browser's Web Push subscription. If permission is
 * already granted it re-registers the subscription with the backend on mount (so a fresh login is
 * reachable); otherwise expose `enable()` to prompt the user.
 */
export function usePush() {
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');

  const subscribeNow = useCallback(async () => {
    const reg = await navigator.serviceWorker.ready;
    const { data } = await api.get<{ publicKey: string }>('/push/public-key');
    const existing = await reg.pushManager.getSubscription();
    const sub =
      existing ??
      (await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(data.publicKey),
      }));
    await api.post('/push/subscribe', sub.toJSON());
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const ok = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    setSupported(ok);
    if (!ok) return;
    setPermission(Notification.permission);
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => {
        if (Notification.permission === 'granted') {
          subscribeNow().catch((e) => console.warn('[push] auto-subscribe failed', e));
        }
      })
      .catch((e) => console.warn('[push] SW registration failed', e));
  }, [subscribeNow]);

  const enable = useCallback(async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
    const perm = await Notification.requestPermission();
    setPermission(perm);
    if (perm === 'granted') {
      await subscribeNow();
    }
  }, [subscribeNow]);

  return { supported, permission, enable };
}
