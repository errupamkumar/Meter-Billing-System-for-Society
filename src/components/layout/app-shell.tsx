
"use client";

import React, { useState, useEffect } from 'react';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarTrigger,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
} from '@/components/ui/sidebar';
import { Gauge, LogOut, Bell, BellPlus, UserCircle, Settings as SettingsIcon } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { NotificationDto } from '@/types/dto';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDistanceToNow, parseISO } from 'date-fns';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useFeatures } from '@/hooks/use-features';
import { usePush } from '@/hooks/use-push';
import type { FeatureKey } from '@/types/modules';

interface AppShellProps {
  children: React.ReactNode;
  navItems: NavItem[];
  title: string;
}

export interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  active?: boolean;
  /** If set, this item is hidden when the society has disabled the feature. */
  feature?: FeatureKey;
}

// Notification fetching and marking as read
const fetchNotifications = async (): Promise<{ content: NotificationDto[] }> => {
    const { data } = await api.get('/notifications?page=0&size=5&sort=createdAt,desc'); // Fetch latest 5
    return data;
};

const fetchUnreadCount = async (): Promise<number> => {
    console.log("[AppShell] Fetching unread notification count...");
    const { data } = await api.get<number>('/notifications/unread-count');
    console.log("[AppShell] Unread count fetched:", data);
    return data;
}

const markAsRead = async (notificationId: string) => {
    await api.put(`/notifications/${notificationId}/read`);
};

const markAllAsRead = async () => {
    await api.put('/notifications/read-all');
}


export function AppShell({ children, navItems, title }: AppShellProps) {
  const router = useRouter();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [userName, setUserName] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // Hide nav items whose feature the society has disabled. Until features load, show everything.
  const { data: features } = useFeatures();
  const visibleNavItems = navItems.filter(
    (item) => !item.feature || !features || features[item.feature] !== false
  );

  // Web Push: registers the service worker and lets the user enable browser notifications.
  const { supported: pushSupported, permission: pushPermission, enable: enablePush } = usePush();

  useEffect(() => {
    const storedName = localStorage.getItem('userName');
    const storedEmail = localStorage.getItem('userEmail');
    if (storedName) setUserName(storedName);
    if (storedEmail) setUserEmail(storedEmail);
  }, []);


  const { data: notificationsData, refetch: refetchNotifications } = useQuery({
    queryKey: ['userNotifications'],
    queryFn: fetchNotifications,
    staleTime: 1000 * 60, // 1 minute
  });
  const notifications = notificationsData?.content ?? [];

  const { data: unreadCount = 0, refetch: refetchUnreadCount } = useQuery({
    queryKey: ['unreadNotificationCount'],
    queryFn: fetchUnreadCount,
    staleTime: 1000 * 30,
  });

  const markReadMutation = useMutation({
    mutationFn: markAsRead,
    onSuccess: () => {
        refetchNotifications();
        refetchUnreadCount();
    },
  });

  const markAllReadMutation = useMutation({
      mutationFn: markAllAsRead,
      onSuccess: () => {
          refetchNotifications();
          refetchUnreadCount();
          toast({title: "All notifications marked as read."});
      }
  });

    useEffect(() => {
        const token = localStorage.getItem('authToken');
        if (!token || typeof window === 'undefined') {
            console.warn("[AppShell SSE] No auth token found or not in browser, SSE connection not initiated.");
            return;
        }

        const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api';
        const sseBase = apiBaseUrl.endsWith('/api') ? apiBaseUrl.slice(0, -4) : apiBaseUrl;
        const sseUrl = `${sseBase}/api/notifications/stream?token=${encodeURIComponent(token)}`;
        console.log("[AppShell SSE] Attempting to connect to SSE stream:", sseUrl);

        let eventSource: EventSource;
        try {
             eventSource = new EventSource(sseUrl);
        } catch(e) {
            console.error("[AppShell SSE] Failed to create EventSource:", e);
            return;
        }

        let hasOpened = false;
        eventSource.onopen = () => {
            hasOpened = true;
            console.log("[AppShell SSE] Connection to notification stream opened.");
        };

        eventSource.addEventListener("new_notification", (event) => {
            console.log("[AppShell SSE] Received new_notification event:", event.data);
            try {
                const newNotification: NotificationDto = JSON.parse(event.data);
                toast({
                    title: `New Notification: ${newNotification.title}`,
                    description: newNotification.message.substring(0, 100) + (newNotification.message.length > 100 ? "..." : ""),
                });
                refetchUnreadCount();
                refetchNotifications();
            } catch (e) {
                console.error("[AppShell SSE] Error processing new_notification data:", e);
            }
        });

        eventSource.addEventListener("connection", (event) => {
            console.log("[AppShell SSE] Received connection confirmation event:", event.data);
        });

        eventSource.addEventListener("heartbeat", (event) => {});

        eventSource.onerror = () => {
            // Use warn (not error) so this isn't promoted to the Next.js unhandled-error overlay;
            // a notification-stream blip should never look like an app crash.
            if (eventSource.readyState === EventSource.CONNECTING) {
                console.warn("[AppShell SSE] Notification stream dropped; the browser is reconnecting.");
                return;
            }
            // readyState CLOSED: the browser will not retry. Stop here.
            eventSource.close();
            if (!hasOpened) {
                // It closed before ever opening -> the token was almost certainly rejected
                // (expired, or the user no longer exists, e.g. after a data reset). The axios 401
                // interceptor handles redirecting on the next API call; just hint here.
                console.warn("[AppShell SSE] Stream rejected before opening - your session may have expired. Please sign in again.");
            } else {
                console.warn("[AppShell SSE] Notification stream closed by the server.");
            }
        };

        return () => {
            console.log("[AppShell SSE] Closing notification stream connection.");
            eventSource.close();
        };
    }, [refetchNotifications, refetchUnreadCount, toast]);


  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userId');
    localStorage.removeItem('userRole');
    toast({ title: 'Logged Out', description: 'Redirecting to login page...' });
    router.push('/');
  };

  const getInitials = (name: string | null, email: string | null): string => {
    if (name) {
      const parts = name.split(' ');
      if (parts.length > 1) {
        return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
      }
      return name.substring(0, 2).toUpperCase();
    }
    if (email) {
      return email.substring(0, 2).toUpperCase();
    }
    return 'U';
  };

  return (
    <SidebarProvider defaultOpen>
      <Sidebar>
        <SidebarHeader className="flex items-center justify-between p-4">
           <div className="flex items-center gap-2">
            <Gauge className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-semibold">MeterMaestro</h1>
           </div>
          <SidebarTrigger className="hidden md:flex" />
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {visibleNavItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <Link href={item.href} passHref legacyBehavior>
                  <SidebarMenuButton
                     isActive={item.active}
                     tooltip={item.label}
                   >
                    <item.icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          {/* Simplified footer, user info moved to header */}
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="flex flex-col"> {/* Added flex flex-col */}
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b bg-background/80 px-4 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="md:hidden" />
            <h2 className="text-lg font-semibold md:hidden">{title}</h2>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Enable browser push notifications (shown until granted) */}
            {pushSupported && pushPermission !== 'granted' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={enablePush}
                className="gap-1 text-muted-foreground hover:text-foreground"
                title="Enable browser notifications"
              >
                <BellPlus className="h-4 w-4" />
                <span className="hidden sm:inline">Enable alerts</span>
              </Button>
            )}
            {/* Notification Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative rounded-full hover:bg-accent/50 p-2">
                  <Bell className="h-5 w-5 text-primary" />
                  {unreadCount > 0 && (
                    <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 w-4 p-0 justify-center text-xs animate-pulse">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </Badge>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel className="flex justify-between items-center">
                  Notifications
                  {notifications.length > 0 && unreadCount > 0 && (
                      <Button variant="link" size="sm" className="p-0 h-auto text-xs text-primary hover:underline" onClick={() => markAllReadMutation.mutate()} disabled={markAllReadMutation.isPending}>
                          Mark all as read
                      </Button>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications.length === 0 ? (
                  <DropdownMenuItem disabled className="text-center text-muted-foreground py-4">No new notifications</DropdownMenuItem>
                ) : (
                  notifications.map((notif) => (
                    <DropdownMenuItem
                      key={notif.id}
                      className={`flex flex-col items-start gap-1 p-2 cursor-pointer hover:bg-accent/50 ${!notif.read ? 'bg-primary/10' : ''}`}
                      onClick={() => {
                          if (!notif.read) markReadMutation.mutate(notif.id);
                          // TODO: Add navigation logic based on notification type if needed
                      }}
                    >
                      <div className="font-semibold text-sm">{notif.title}</div>
                      <p className="text-xs text-muted-foreground line-clamp-2">{notif.message}</p>
                      <p className="text-xs text-muted-foreground/70 self-end">
                          {notif.createdAt ? formatDistanceToNow(parseISO(notif.createdAt), { addSuffix: true }) : '...'}
                      </p>
                    </DropdownMenuItem>
                  ))
                )}
                {notifications.length > 0 && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild className="justify-center">
                          <Link href="/user/notifications" className="text-sm text-primary hover:underline">View All Notifications</Link>
                      </DropdownMenuItem>
                    </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* User Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full p-0 hover:ring-2 hover:ring-primary hover:ring-offset-2 hover:ring-offset-background">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={`https://picsum.photos/seed/${userEmail || 'default'}/40/40`} alt={userName || 'User'} data-ai-hint="profile person" />
                    <AvatarFallback>{getInitials(userName, userEmail)}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{userName || "User"}</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {userEmail || "No email"}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    onClick={() => {
                        toast({ title: "Preferences", description: "Preferences page is not yet implemented." });
                        // router.push('/user/preferences'); // Future: navigate to preferences page
                    }}
                    className="cursor-pointer hover:bg-accent/50"
                >
                  <SettingsIcon className="mr-2 h-4 w-4" />
                  <span>Preferences</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10 hover:bg-destructive/20">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Logout</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">
          {children}
        </main>
        <footer className="sticky bottom-0 z-10 border-t bg-background/80 px-4 py-2 backdrop-blur-sm text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} MeterMaestro by SRM ECO Tech. All rights reserved.
        </footer>
      </SidebarInset>
    </SidebarProvider>
  );
}
