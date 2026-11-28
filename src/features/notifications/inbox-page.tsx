'use client';

import { PageHeader } from '@/components/shared/page';
import { ChannelPreferences } from './channel-preferences';
import { NotificationInbox } from './inbox';

export function InboxPage() {
  return (
    <>
      <PageHeader title="Notifications" description="Announcements and alerts from your society office." />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <NotificationInbox />
        <ChannelPreferences />
      </div>
    </>
  );
}
