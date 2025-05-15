// @ts-nocheck
'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { toast } from '@/hooks/use-toast';
import { Bell, Loader2, MailOpen, CheckCheck } from 'lucide-react';
import type { NotificationDto } from '@/types/dto';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';

// --- React Query Functions ---
const fetchNotifications = async (page: number, size: number): Promise<{ content: NotificationDto[], totalPages: number, totalElements: number, number: number }> => {
    const { data } = await api.get('/notifications', { params: { page, size, sort: 'createdAt,desc' } });
    return data;
};

const markAsReadMutationFn = async (notificationId: string): Promise<void> => {
    await api.put(`/notifications/${notificationId}/read`);
};

const markAllAsReadMutationFn = async (): Promise<void> => {
    await api.put('/notifications/read-all');
};

export default function UserNotificationsPage() {
  const queryClient = useQueryClient();
  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 10;

  const { data: notificationsPage, isLoading, error, refetch } = useQuery({
    queryKey: ['userNotificationsPage', currentPage],
    queryFn: () => fetchNotifications(currentPage, pageSize),
    keepPreviousData: true,
  });
  const notifications = notificationsPage?.content ?? [];
  const totalPages = notificationsPage?.totalPages ?? 0;

  const { data: unreadCount, refetch: refetchUnreadCount } = useQuery({
    queryKey: ['unreadNotificationCount'],
    queryFn: async () => {
        const { data } = await api.get<number>('/notifications/unread-count');
        return data;
    },
    staleTime: 1000 * 30,
  });


  const markReadMutation = useMutation({
    mutationFn: markAsReadMutationFn,
    onSuccess: () => {
      refetch(); // Refetch current page of notifications
      refetchUnreadCount(); // Refetch unread count
      queryClient.invalidateQueries({queryKey: ['userNotifications']}); // Invalidate AppShell query
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.response?.data?.message || 'Failed to mark as read.', variant: 'destructive' });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: markAllAsReadMutationFn,
    onSuccess: () => {
      toast({ title: 'All Read', description: 'All notifications marked as read.' });
      refetch();
      refetchUnreadCount();
      queryClient.invalidateQueries({queryKey: ['userNotifications']});
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.response?.data?.message || 'Failed to mark all as read.', variant: 'destructive' });
    },
  });

  const handleMarkAsRead = (id: string, isAlreadyRead: boolean) => {
    if (!isAlreadyRead) {
      markReadMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Bell /> Your Notifications</h1>
        {unreadCount > 0 && (
            <Button onClick={() => markAllReadMutation.mutate()} disabled={markAllReadMutation.isPending}>
                {markAllReadMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCheck className="mr-2 h-4 w-4" />}
                Mark All as Read ({unreadCount})
            </Button>
        )}
      </div>
      <p className="text-muted-foreground">Stay updated with important announcements and alerts.</p>

      <Card>
        <CardHeader><CardTitle>Inbox</CardTitle></CardHeader>
        <CardContent>
          {isLoading && <div className="text-center p-4"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>}
          {error && <p className="text-destructive">Error loading notifications: {(error as Error).message}</p>}
          {!isLoading && !error && notifications.length === 0 && (
            <p className="text-muted-foreground text-center py-4">You have no notifications.</p>
          )}
          {!isLoading && !error && notifications.length > 0 && (
            <div className="space-y-3">
              {notifications.map(notif => (
                <Card
                  key={notif.id}
                  className={`cursor-pointer hover:shadow-lg transition-shadow ${!notif.read ? 'border-primary bg-primary/5' : 'bg-card'}`}
                  onClick={() => handleMarkAsRead(notif.id, notif.read)}
                >
                  <CardHeader className="pb-2 flex flex-row justify-between items-start">
                    <CardTitle className="text-md">{notif.title}</CardTitle>
                    {!notif.read && <Badge variant="default" className="text-xs">New</Badge>}
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground pt-0">
                    <p className="line-clamp-3">{notif.message}</p>
                    <div className="text-xs text-muted-foreground/80 mt-2 flex justify-between items-center">
                      <span>From: {notif.senderName || 'System'}</span>
                      <span>{formatDistanceToNow(parseISO(notif.createdAt), { addSuffix: true })}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
        {totalPages > 1 && (
          <CardFooter className="flex justify-end space-x-2">
            <span className="text-sm text-muted-foreground">Page {currentPage + 1} of {totalPages}</span>
            <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(0, p - 1))} disabled={currentPage === 0 || isLoading}>Previous</Button>
            <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))} disabled={currentPage >= totalPages - 1 || isLoading}>Next</Button>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
