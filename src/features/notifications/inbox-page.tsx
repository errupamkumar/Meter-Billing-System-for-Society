'use client';

import { PageHeader } from '@/components/shared/page';
import { NotificationInbox } from './inbox';

export function InboxPage() {
  return (
    <>
      <PageHeader title="Notifications" description="Announcements and alerts from your society office." />
      <div className="max-w-3xl">
        <NotificationInbox />
      </div>
    </>
  );
}
