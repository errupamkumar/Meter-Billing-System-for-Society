'use client';

/**
 * Real-time notifications (Server-Sent Events) and browser Web Push.
 * Behaviour is unchanged from v1: the JWT goes in `?token=` because EventSource cannot send headers.
 */
import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiOrigin } from '@/config/env';
import { getToken } from '@/lib/auth/session';
import { notify } from '@/lib/notify';
import { keys } from '@/lib/query';
import type { NotificationItem } from '@/types/api';
import { notificationsApi } from './api';

export function useNotificationStream(enabled: boolean) {
  const qc = useQueryClient();
  useEffect(() => {
    const token = getToken();
    if (!enabled || !token || typeof EventSource === 'undefined') return;
    const source = new EventSource(`${apiOrigin}/api/notifications/stream?token=${encodeURIComponent(token)}`);
    source.addEventListener('new_notification', (event) => {
      try {
        const n = JSON.parse((event as MessageEvent<string>).data) as NotificationItem;
        const message = n.message ?? '';
        notify.info(n.title, message.length > 120 ? `${message.slice(0, 120)}…` : message);
      } catch {
        // malformed event: still refresh counts below
      }
      void qc.invalidateQueries({ queryKey: keys.notifications.all });
    });
    source.onerror = () => {
      // CONNECTING: the browser retries on its own. CLOSED: stop; the 401 interceptor handles expiry.
      if (source.readyState === EventSource.CLOSED) source.close();
    };
    return () => source.close();
  }, [enabled, qc]);
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const raw = atob((base64String + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export function usePush(enabled: boolean) {
  const [supported] = useState(
    () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
  );
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'default',
  );

  const subscribeNow = useCallback(async () => {
    const reg = await navigator.serviceWorker.ready;
    const { publicKey } = await notificationsApi.publicKey();
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) }));
    await notificationsApi.subscribePush(sub.toJSON());
  }, []);

  useEffect(() => {
    if (!enabled || !supported) return;
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => {
        if (Notification.permission === 'granted') subscribeNow().catch((e) => console.warn('[push] subscribe failed', e));
      })
      .catch((e) => console.warn('[push] service worker registration failed', e));
  }, [enabled, supported, subscribeNow]);

  const enable = useCallback(async () => {
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === 'granted') {
      await subscribeNow();
      notify.success('Browser alerts are on');
    }
  }, [subscribeNow]);

  return { supported, permission, enable };
}
