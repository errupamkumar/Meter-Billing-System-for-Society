import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { normalizePage, type Page } from '@/lib/api/page';
import { keys, useAppMutation } from '@/lib/query';
import type { BroadcastRequest, CreateNotificationRequest, NotificationItem } from '@/types/api';

export const notificationsApi = {
  page: async (page: number, size: number) =>
    normalizePage((await api.get<Page<NotificationItem>>('/notifications', { params: { page, size, sort: 'createdAt,desc' } })).data),
  unreadCount: async () => (await api.get<number>('/notifications/unread-count')).data,
  markRead: async (id: string) => {
    await api.put(`/notifications/${id}/read`);
  },
  markAllRead: async () => {
    await api.put('/notifications/read-all');
  },
  send: async (body: CreateNotificationRequest) => (await api.post<NotificationItem>('/notifications', body)).data,
  broadcast: async (body: BroadcastRequest) =>
    (await api.post<{ recipients: number; channels: string[] }>('/notifications/broadcast', body)).data,
  publicKey: async () => (await api.get<{ publicKey: string }>('/push/public-key')).data,
  subscribePush: async (sub: PushSubscriptionJSON) => {
    await api.post('/push/subscribe', sub);
  },
};

export function useNotificationsPage(page: number, size = 10) {
  return useQuery({
    queryKey: keys.notifications.page(page, size),
    queryFn: () => notificationsApi.page(page, size),
    placeholderData: (prev) => prev,
  });
}

export function useUnreadCount() {
  return useQuery({ queryKey: keys.notifications.unread, queryFn: notificationsApi.unreadCount, staleTime: 30_000 });
}

export function useMarkRead() {
  return useAppMutation({ mutationFn: notificationsApi.markRead, error: 'Could not mark as read', invalidate: [keys.notifications.all] });
}

export function useMarkAllRead() {
  return useAppMutation({
    mutationFn: notificationsApi.markAllRead,
    success: 'All notifications marked as read',
    error: 'Could not mark all as read',
    invalidate: [keys.notifications.all],
  });
}

export function useSendNotification(onDone?: () => void) {
  return useAppMutation({
    mutationFn: notificationsApi.send,
    success: 'Notification sent',
    error: 'Could not send the notification',
    invalidate: [keys.notifications.all],
    onSuccess: () => onDone?.(),
  });
}
