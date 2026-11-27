'use client';

import Link from 'next/link';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/menu';
import { formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useMarkAllRead, useMarkRead, useNotificationsPage, useUnreadCount } from '@/features/notifications/api';

export function NotificationBell({ viewAllHref }: { viewAllHref: string }) {
  const { data: page } = useNotificationsPage(0, 5);
  const { data: unread = 0 } = useUnreadCount();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const items = page?.content ?? [];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'} className="relative">
          <Bell strokeWidth={1.5} className="size-[18px]" />
          {unread > 0 && <span aria-hidden className="absolute top-2 right-2 size-2 rounded-full bg-primary ring-2 ring-background" />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[22rem] p-0">
        <div className="flex items-center justify-between px-3 py-2.5">
          <span className="text-sm font-medium">Notifications</span>
          {unread > 0 ? (
            <button
              type="button"
              className="text-xs text-primary hover:underline disabled:opacity-50"
              onClick={() => markAll.mutate()}
              disabled={markAll.isPending}
            >
              Mark all as read
            </button>
          ) : (
            <span className="text-xs text-muted-foreground">All caught up</span>
          )}
        </div>
        <DropdownMenuSeparator className="mx-0 my-0" />
        <div className="max-h-[360px] overflow-y-auto p-1">
          {items.length === 0 ? (
            <p className="px-3 py-8 text-center text-[13px] text-muted-foreground">No notifications yet</p>
          ) : (
            items.map((n) => (
              <DropdownMenuItem
                key={n.id}
                className="h-auto flex-col items-start gap-0.5 px-2.5 py-2"
                onSelect={() => !n.read && markRead.mutate(n.id)}
              >
                <span className="flex w-full items-center gap-2">
                  {!n.read && <span aria-label="Unread" className="size-1.5 shrink-0 rounded-full bg-primary" />}
                  <span className={cn('truncate text-[13px]', !n.read ? 'font-medium text-foreground' : 'text-subtle')}>{n.title}</span>
                </span>
                <span className="line-clamp-2 text-xs text-muted-foreground">{n.message}</span>
                <span className="text-[11px] text-muted-foreground tabular">{formatRelative(n.createdAt)}</span>
              </DropdownMenuItem>
            ))
          )}
        </div>
        <DropdownMenuSeparator className="mx-0 my-0" />
        <Link href={viewAllHref} className="block px-3 py-2.5 text-center text-[13px] text-primary hover:bg-hover">
          View all notifications
        </Link>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
