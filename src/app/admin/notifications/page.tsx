// @ts-nocheck
'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { Bell, PlusCircle, Users, Building, Home, Loader2, Send, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import type { CreateNotificationRequestDto, NotificationDto, UserDto as UserLookupDto } from '@/types/dto';
import type { ComplexLookupDto, BuildingLookupDto as BuildingLookupDtoType } from '@/types/dto/lookup';
import { formatDistanceToNow, parseISO } from 'date-fns';

// --- Zod Schema for Notification Form ---
const notificationFormSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters.").max(255),
  message: z.string().min(10, "Message must be at least 10 characters."),
  targetType: z.enum(['USER', 'BUILDING', 'COMPLEX', 'ROLE', 'ALL_RESIDENTS', 'ALL_STAFF', 'GLOBAL'], {
    required_error: "Target type is required.",
  }),
  targetUserId: z.string().optional(),
  targetBuildingId: z.string().optional(),
  targetComplexId: z.string().optional(),
  targetRole: z.enum(['ADMIN', 'STAFF', 'RESIDENT']).optional(),
}).refine(data => {
    if (data.targetType === 'USER' && !data.targetUserId) return false;
    if (data.targetType === 'BUILDING' && !data.targetBuildingId) return false;
    if (data.targetType === 'COMPLEX' && !data.targetComplexId) return false;
    if (data.targetType === 'ROLE' && !data.targetRole) return false;
    return true;
}, {
    message: "Please select a specific target ID or role based on the target type.",
    path: ['targetUserId'], // General path, error shown under one field.
});

type NotificationFormValues = z.infer<typeof notificationFormSchema>;

// --- React Query Functions ---
const sendNotificationMutationFn = async (notificationData: CreateNotificationRequestDto): Promise<NotificationDto> => {
  const { data } = await api.post<NotificationDto>('/notifications', notificationData);
  return data;
};

const fetchSentNotifications = async (): Promise<{ content: NotificationDto[] }> => {
    // This endpoint might need to be different, e.g., /notifications/sent by current admin/staff
    // Or it could be the main /notifications endpoint filtered by sender if backend supports it.
    // For now, assuming a general fetch.
    const { data } = await api.get('/notifications?page=0&size=20&sort=createdAt,desc'); // Fetch recent 20 sent
    return data;
};

// Lookup functions (assuming they exist from other pages or are created)
const fetchUsersLookup = async (): Promise<UserLookupDto[]> => {
    const { data } = await api.get<UserLookupDto[]>('/users'); // Or a specific lookup endpoint
    return data;
};
const fetchComplexesLookup = async (): Promise<ComplexLookupDto[]> => {
    const { data } = await api.get<ComplexLookupDto[]>('/lookup/complexes');
    return data;
};
const fetchBuildingsLookup = async (complexId?: string): Promise<BuildingLookupDtoType[]> => {
    if (!complexId) return [];
    const { data } = await api.get<BuildingLookupDtoType[]>(`/lookup/complexes/${complexId}/buildings`);
    return data;
};

export default function AdminNotificationsPage() {
  const queryClient = useQueryClient();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedComplexForBuildingLookup, setSelectedComplexForBuildingLookup] = useState<string | undefined>();

  const form = useForm<NotificationFormValues>({
    resolver: zodResolver(notificationFormSchema),
    defaultValues: {
      title: '',
      message: '',
      targetType: undefined,
    },
  });

  const { data: sentNotificationsPage, isLoading: isLoadingSentNotifications, refetch: refetchSentNotifications } = useQuery({
    queryKey: ['adminSentNotifications'],
    queryFn: fetchSentNotifications,
  });
  const sentNotifications = sentNotificationsPage?.content ?? [];

  // Lookups
  const { data: usersLookup = [], isLoading: isLoadingUsers } = useQuery<UserLookupDto[]>({ queryKey: ['usersLookupForNotif'], queryFn: fetchUsersLookup });
  const { data: complexesLookup = [], isLoading: isLoadingComplexes } = useQuery<ComplexLookupDto[]>({ queryKey: ['complexesLookupForNotif'], queryFn: fetchComplexesLookup });
  const { data: buildingsLookup = [], isLoading: isLoadingBuildings } = useQuery<BuildingLookupDtoType[]>({
    queryKey: ['buildingsLookupForNotif', selectedComplexForBuildingLookup],
    queryFn: () => fetchBuildingsLookup(selectedComplexForBuildingLookup),
    enabled: !!selectedComplexForBuildingLookup,
  });


  const sendNotificationMutation = useMutation({
    mutationFn: sendNotificationMutationFn,
    onSuccess: () => {
      toast({ title: 'Notification Sent Successfully' });
      queryClient.invalidateQueries({ queryKey: ['adminSentNotifications'] });
      queryClient.invalidateQueries({ queryKey: ['userNotifications'] }); // Invalidate for recipients
      queryClient.invalidateQueries({ queryKey: ['unreadNotificationCount'] });
      setIsCreateModalOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({ title: 'Error Sending Notification', description: error.response?.data?.message || error.message, variant: 'destructive' });
    },
  });

  const onSubmit = (values: NotificationFormValues) => {
    sendNotificationMutation.mutate(values);
  };

  const targetType = form.watch("targetType");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Bell /> Manage Notifications</h1>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          <PlusCircle className="mr-2 h-4 w-4" /> Create New Notification
        </Button>
      </div>
      <p className="text-muted-foreground">Send and manage notifications for users, buildings, or complexes.</p>

      <Card>
        <CardHeader><CardTitle>Recently Sent Notifications</CardTitle></CardHeader>
        <CardContent>
          {isLoadingSentNotifications && <Loader2 className="mx-auto h-6 w-6 animate-spin" />}
          {!isLoadingSentNotifications && sentNotifications.length === 0 && <p className="text-muted-foreground">No notifications sent recently.</p>}
          <div className="space-y-3">
            {sentNotifications.map(notif => (
              <div key={notif.id} className="p-3 border rounded-md bg-card shadow-sm">
                <p className="font-semibold">{notif.title}</p>
                <p className="text-sm text-muted-foreground line-clamp-2">{notif.message}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Sent {formatDistanceToNow(parseISO(notif.createdAt), { addSuffix: true })} to {notif.targetDescription}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Create Notification Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create New Notification</DialogTitle>
            <DialogDescription>Compose and send a new notification.</DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField control={form.control} name="title" render={({ field }) => (
                <FormItem><FormLabel>Title</FormLabel><FormControl><Input placeholder="Important Update" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="message" render={({ field }) => (
                <FormItem><FormLabel>Message</FormLabel><FormControl><Textarea placeholder="Enter your notification message here..." {...field} rows={4} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="targetType" render={({ field }) => (
                <FormItem><FormLabel>Target Audience</FormLabel>
                  <Select onValueChange={(value) => { field.onChange(value); form.setValue('targetUserId', undefined); form.setValue('targetBuildingId', undefined); form.setValue('targetComplexId', undefined); form.setValue('targetRole', undefined); setSelectedComplexForBuildingLookup(undefined); }} value={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select target..." /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="USER">Specific User</SelectItem>
                      <SelectItem value="BUILDING">All Residents in a Building</SelectItem>
                      <SelectItem value="COMPLEX">All Residents in a Complex</SelectItem>
                      <SelectItem value="ROLE">Specific Role (e.g., All Staff)</SelectItem>
                      <SelectItem value="ALL_RESIDENTS">All Residents</SelectItem>
                      <SelectItem value="ALL_STAFF">All Staff</SelectItem>
                      <SelectItem value="GLOBAL">All Users</SelectItem>
                    </SelectContent>
                  </Select><FormMessage />
                </FormItem>
              )} />

              {targetType === 'USER' && (
                <FormField control={form.control} name="targetUserId" render={({ field }) => (
                  <FormItem><FormLabel>Target User</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} disabled={isLoadingUsers}>
                      <FormControl><SelectTrigger><SelectValue placeholder={isLoadingUsers ? "Loading users..." : "Select user..."} /></SelectTrigger></FormControl>
                      <SelectContent>{usersLookup.map(u => <SelectItem key={u.id} value={u.id}>{u.name} ({u.email})</SelectItem>)}</SelectContent>
                    </Select><FormMessage />
                  </FormItem>
                )} />
              )}
              {targetType === 'COMPLEX' && (
                <FormField control={form.control} name="targetComplexId" render={({ field }) => (
                  <FormItem><FormLabel>Target Complex</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} disabled={isLoadingComplexes}>
                      <FormControl><SelectTrigger><SelectValue placeholder={isLoadingComplexes ? "Loading complexes..." : "Select complex..."} /></SelectTrigger></FormControl>
                      <SelectContent>{complexesLookup.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                    </Select><FormMessage />
                  </FormItem>
                )} />
              )}
              {targetType === 'BUILDING' && (
                <>
                  <FormField control={form.control} name="targetComplexId" render={({ field }) => ( // For filtering buildings
                    <FormItem><FormLabel>Select Complex (for Building)</FormLabel>
                      <Select onValueChange={(value) => { field.onChange(value); setSelectedComplexForBuildingLookup(value); form.setValue('targetBuildingId', undefined); }} value={field.value} disabled={isLoadingComplexes}>
                        <FormControl><SelectTrigger><SelectValue placeholder={isLoadingComplexes ? "Loading complexes..." : "Select complex..."} /></SelectTrigger></FormControl>
                        <SelectContent>{complexesLookup.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                      </Select><FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="targetBuildingId" render={({ field }) => (
                    <FormItem><FormLabel>Target Building</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} disabled={isLoadingBuildings || !selectedComplexForBuildingLookup}>
                        <FormControl><SelectTrigger><SelectValue placeholder={isLoadingBuildings ? "Loading buildings..." : "Select building..."} /></SelectTrigger></FormControl>
                        <SelectContent>{buildingsLookup.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                      </Select><FormMessage />
                    </FormItem>
                  )} />
                </>
              )}
              {targetType === 'ROLE' && (
                 <FormField control={form.control} name="targetRole" render={({ field }) => (
                  <FormItem><FormLabel>Target Role</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select role..." /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="ADMIN">Admin</SelectItem>
                        <SelectItem value="STAFF">Staff</SelectItem>
                        <SelectItem value="RESIDENT">Resident</SelectItem>
                      </SelectContent>
                    </Select><FormMessage />
                  </FormItem>
                )} />
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={sendNotificationMutation.isPending}>
                  {sendNotificationMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Send Notification
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
