'use client';

/**
 * Per-person delivery channels (GET/PUT /api/notifications/preferences, which existed without a UI).
 * In-app is always on. Email, SMS, WhatsApp and push reach people only when the society has
 * connected that provider; the copy says so instead of promising delivery.
 */
import { useQuery } from '@tanstack/react-query';
import { BellRing, Mail, MessageCircle, MessageSquareText, MonitorSmartphone } from 'lucide-react';
import { Section } from '@/components/shared/page';
import { Skeleton } from '@/components/ui/primitives';
import { Switch } from '@/components/ui/toggles';
import { api } from '@/lib/api/client';
import { keys, useAppMutation } from '@/lib/query';

export type NotificationChannel = 'IN_APP' | 'EMAIL' | 'SMS' | 'WHATSAPP' | 'PUSH';
type Preferences = Partial<Record<NotificationChannel, boolean>>;

export const preferencesApi = {
  get: async () => (await api.get<Preferences>('/notifications/preferences')).data,
  set: async ({ channel, enabled }: { channel: NotificationChannel; enabled: boolean }) =>
    (await api.put<Preferences>(`/notifications/preferences/${channel}`, null, { params: { enabled } })).data,
};

const CHANNELS: { channel: NotificationChannel; label: string; hint: string; icon: React.ElementType }[] = [
  { channel: 'IN_APP', label: 'In the app', hint: 'Always on, so nothing from the society office is missed.', icon: MonitorSmartphone },
  { channel: 'PUSH', label: 'Browser and phone alerts', hint: 'Also needs “Enable alerts” in the top bar on each device.', icon: BellRing },
  { channel: 'EMAIL', label: 'Email', hint: 'Sent to the email on your account when the society has email set up.', icon: Mail },
  { channel: 'SMS', label: 'SMS', hint: 'Sent to the phone on your account when the society has SMS set up.', icon: MessageSquareText },
  { channel: 'WHATSAPP', label: 'WhatsApp', hint: 'Sent when the society has WhatsApp set up.', icon: MessageCircle },
];

export function ChannelPreferences() {
  const prefs = useQuery({ queryKey: keys.notificationPreferences, queryFn: preferencesApi.get });
  const update = useAppMutation({
    mutationFn: preferencesApi.set,
    success: (_d, v) => `${CHANNELS.find((c) => c.channel === v.channel)?.label} ${v.enabled ? 'turned on' : 'turned off'}`,
    error: 'Could not update your preference',
    invalidate: [keys.notificationPreferences],
  });

  return (
    <Section title="How you are notified" description="Choose the channels for announcements, bills and reminders.">
      <ul className="flex flex-col divide-y">
        {CHANNELS.map(({ channel, label, hint, icon: Icon }) => {
          const id = `pref-${channel.toLowerCase()}`;
          const locked = channel === 'IN_APP';
          const checked = locked || (prefs.data?.[channel] ?? true);
          return (
            <li key={channel} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <div className="flex min-w-0 gap-3">
                <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                <div>
                  <label htmlFor={id} className="text-sm font-medium">
                    {label}
                  </label>
                  <p className="text-xs text-muted-foreground">{hint}</p>
                </div>
              </div>
              {prefs.isLoading ? (
                <Skeleton className="h-5 w-9" />
              ) : (
                <Switch
                  id={id}
                  checked={checked}
                  disabled={locked || update.isPending}
                  onCheckedChange={(enabled) => update.mutate({ channel, enabled })}
                />
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
