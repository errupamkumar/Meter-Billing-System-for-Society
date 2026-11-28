'use client';

import * as React from 'react';
import { CheckCheck, Inbox } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/shared/data-table';
import { EmptyState, ErrorState, LoadingRows, Section } from '@/components/shared/page';
import { formatDateTime, formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useMarkAllRead, useMarkRead, useNotificationsPage, useUnreadCount } from './api';

/** The signed-in user's notifications. Clicking an unread one marks it read (v1 behaviour). */
export function NotificationInbox({ title = 'Inbox' }: { title?: string }) {
  const [page, setPage] = React.useState(0);
  const list = useNotificationsPage(page, 10);
  const { data: unread = 0 } = useUnreadCount();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();

  return (
    <Section
      title={title}
      description={unread > 0 ? `${unread} unread` : 'All caught up'}
      flush
      actions={
        unread > 0 ? (
          <Button variant="secondary" size="sm" onClick={() => markAll.mutate()} loading={markAll.isPending}>
            {!markAll.isPending && <CheckCheck />} Mark all as read
          </Button>
        ) : undefined
      }
    >
      {list.isLoading ? (
        <LoadingRows />
      ) : list.error ? (
        <ErrorState error={list.error} onRetry={list.refetch} />
      ) : !list.data?.content.length ? (
        <EmptyState icon={Inbox} title="No notifications yet" description="Notices from your society office appear here." />
      ) : (
        <ul className="divide-y">
          {list.data.content.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => !n.read && markRead.mutate(n.id)}
                className={cn('flex w-full gap-3 px-5 py-4 text-left transition-colors hover:bg-hover', !n.read && 'bg-primary-soft')}
              >
                <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-primary')} aria-hidden />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className={cn('truncate text-sm', n.read ? 'text-foreground' : 'font-medium text-foreground')}>{n.title}</span>
                    {/* Name comes from the visible text (WCAG 2.5.3); unread state is announced, not shown twice. */}
                    {!n.read && <span className="sr-only">Unread. Select to mark as read.</span>}
                    <span className="shrink-0 text-xs text-muted-foreground tabular" title={formatDateTime(n.createdAt)}>
                      {formatRelative(n.createdAt)}
                    </span>
                  </span>
                  <span className="text-[13px] whitespace-pre-line text-subtle">{n.message}</span>
                  <span className="text-xs text-muted-foreground">From {n.senderName || 'System'}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} totalPages={list.data?.totalPages ?? 0} totalElements={list.data?.totalElements} onPageChange={setPage} disabled={list.isFetching} />
    </Section>
  );
}
