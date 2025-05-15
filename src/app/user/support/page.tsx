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
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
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
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { LifeBuoy, PlusCircle, MessageSquare, Loader2, ArrowLeft } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format, parseISO, isValid } from 'date-fns';
import Link from 'next/link';

// --- DTOs (match backend) ---
interface SupportTicketDto {
  id: string;
  residentUserId: string;
  residentName: string;
  assignedStaffUserId?: string;
  assignedStaffName?: string;
  title: string;
  description: string;
  category: 'PLUMBING' | 'ELECTRICAL' | 'GENERAL_MAINTENANCE' | 'BILLING_QUERY' | 'OTHER';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  createdAt: string; // ISO Date string
  updatedAt: string; // ISO Date string
  resolvedAt?: string;
  comments?: SupportTicketCommentDto[];
}

interface CreateSupportTicketDto {
  title: string;
  description: string;
  category: 'PLUMBING' | 'ELECTRICAL' | 'GENERAL_MAINTENANCE' | 'BILLING_QUERY' | 'OTHER';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
}

interface SupportTicketCommentDto {
  id: string;
  commenterUserId: string;
  commenterName: string;
  text: string;
  createdAt: string; // ISO Date string
}

interface CreateSupportTicketCommentDto {
  text: string;
}

// --- Zod Schemas ---
const createTicketSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters.").max(100, "Title must be at most 100 characters."),
  description: z.string().min(10, "Description must be at least 10 characters."),
  category: z.enum(['PLUMBING', 'ELECTRICAL', 'GENERAL_MAINTENANCE', 'BILLING_QUERY', 'OTHER'], {
    required_error: "Please select a category.",
  }),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
});
type CreateTicketFormValues = z.infer<typeof createTicketSchema>;

const addCommentSchema = z.object({
  text: z.string().min(1, "Comment cannot be empty.").max(2000, "Comment is too long."),
});
type AddCommentFormValues = z.infer<typeof addCommentSchema>;

// --- React Query Functions ---
const fetchMyTickets = async (page: number, size: number): Promise<{ content: SupportTicketDto[], totalPages: number, totalElements: number, number: number }> => {
  const { data } = await api.get('/support-tickets/my-tickets', { params: { page, size, sort: 'updatedAt,desc' } });
  return data;
};

const createTicketMutationFn = async (ticketData: CreateSupportTicketDto): Promise<SupportTicketDto> => {
  const { data } = await api.post<SupportTicketDto>('/support-tickets', ticketData);
  return data;
};

const fetchTicketDetails = async (ticketId: string): Promise<SupportTicketDto> => {
  const { data } = await api.get<SupportTicketDto>(`/support-tickets/${ticketId}`);
  return data;
};

const addCommentMutationFn = async (params: { ticketId: string; commentData: CreateSupportTicketCommentDto }): Promise<SupportTicketDto> => {
  const { ticketId, commentData } = params;
  const { data } = await api.post<SupportTicketDto>(`/support-tickets/${ticketId}/comments`, commentData);
  return data;
};

export default function UserSupportPage() {
  const queryClient = useQueryClient();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [viewingTicketId, setViewingTicketId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 10;

  const createTicketForm = useForm<CreateTicketFormValues>({
    resolver: zodResolver(createTicketSchema),
    defaultValues: { title: '', description: '', category: undefined, priority: 'MEDIUM' },
  });

  const addCommentForm = useForm<AddCommentFormValues>({
    resolver: zodResolver(addCommentSchema),
    defaultValues: { text: '' },
  });

  const { data: ticketsPage, isLoading: isLoadingTickets, error: ticketsError, refetch: refetchTickets } = useQuery({
    queryKey: ['mySupportTickets', currentPage],
    queryFn: () => fetchMyTickets(currentPage, pageSize),
    keepPreviousData: true,
  });

  const { data: viewingTicket, isLoading: isLoadingViewingTicket } = useQuery({
    queryKey: ['supportTicketDetails', viewingTicketId],
    queryFn: () => fetchTicketDetails(viewingTicketId!),
    enabled: !!viewingTicketId,
  });

  const createTicketMutation = useMutation({
    mutationFn: createTicketMutationFn,
    onSuccess: () => {
      toast({ title: 'Support Ticket Created', description: 'Your request has been submitted.' });
      queryClient.invalidateQueries({ queryKey: ['mySupportTickets'] });
      setIsCreateModalOpen(false);
      createTicketForm.reset();
    },
    onError: (error: any) => {
      toast({ title: 'Error Creating Ticket', description: error.response?.data?.message || error.message, variant: 'destructive' });
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: addCommentMutationFn,
    onSuccess: (updatedTicket) => {
      toast({ title: 'Comment Added' });
      queryClient.setQueryData(['supportTicketDetails', updatedTicket.id], updatedTicket); // Optimistically update details view
      queryClient.invalidateQueries({ queryKey: ['mySupportTickets'] }); // To update status/updatedAt in list
      addCommentForm.reset();
    },
    onError: (error: any) => {
      toast({ title: 'Error Adding Comment', description: error.response?.data?.message || error.message, variant: 'destructive' });
    },
  });

  const onCreateTicketSubmit = (values: CreateTicketFormValues) => {
    createTicketMutation.mutate(values);
  };

  const onAddCommentSubmit = (values: AddCommentFormValues) => {
    if (!viewingTicketId) return;
    addCommentMutation.mutate({ ticketId: viewingTicketId, commentData: values });
  };

  const formatDate = (dateString?: string) => {
    if (!dateString || !isValid(parseISO(dateString))) return 'N/A';
    return format(parseISO(dateString), 'PPpp');
  };

  const getStatusBadgeVariant = (status?: SupportTicketDto['status']): 'default' | 'secondary' | 'outline' | 'destructive' => {
    switch (status) {
      case 'OPEN': return 'default';
      case 'IN_PROGRESS': return 'secondary';
      case 'RESOLVED': return 'outline'; // Greenish? Or specific color
      case 'CLOSED': return 'destructive'; // Grayish
      default: return 'outline';
    }
  };
  
  const getPriorityBadgeVariant = (priority?: SupportTicketDto['priority']): 'default' | 'secondary' | 'outline' | 'destructive' => {
    switch (priority) {
      case 'LOW': return 'outline';
      case 'MEDIUM': return 'secondary';
      case 'HIGH': return 'default';
      case 'URGENT': return 'destructive';
      default: return 'outline';
    }
  };

  const tickets = ticketsPage?.content ?? [];
  const totalPages = ticketsPage?.totalPages ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold flex items-center gap-2"><LifeBuoy /> Support Center</h1>
         <Button onClick={() => setIsCreateModalOpen(true)}>
          <PlusCircle className="mr-2 h-4 w-4" /> Create New Ticket
        </Button>
      </div>
      <p className="text-muted-foreground">Log issues, ask for help, or track your support requests.</p>

      <Card>
        <CardHeader>
          <CardTitle>Your Support Tickets</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoadingTickets && <div className="text-center p-4"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>}
          {ticketsError && <p className="text-destructive">Error loading tickets: {ticketsError.message}</p>}
          {!isLoadingTickets && !ticketsError && tickets.length === 0 && (
            <p className="text-muted-foreground text-center py-4">You have no support tickets.</p>
          )}
          {!isLoadingTickets && !ticketsError && tickets.length > 0 && (
            <div className="space-y-4">
              {tickets.map(ticket => (
                <Card key={ticket.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-lg">{ticket.title}</CardTitle>
                      <Badge variant={getStatusBadgeVariant(ticket.status)}>{ticket.status}</Badge>
                    </div>
                    <CardDescription className="text-xs">
                      ID: {ticket.id} | Category: {ticket.category} | Priority: <Badge variant={getPriorityBadgeVariant(ticket.priority)} className="px-1 py-0 text-[10px]">{ticket.priority}</Badge>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground pt-0 pb-3">
                    <p className="line-clamp-2">{ticket.description}</p>
                     <div className="text-xs mt-1">
                        Created: {formatDate(ticket.createdAt)} | Last Updated: {formatDate(ticket.updatedAt)}
                     </div>
                  </CardContent>
                  <CardFooter>
                    <Button variant="outline" size="sm" onClick={() => setViewingTicketId(ticket.id)}>
                      <MessageSquare className="mr-2 h-4 w-4" /> View Details & Comments
                    </Button>
                  </CardFooter>
                </Card>
              ))}
               {/* Pagination Controls */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-end space-x-2 pt-4">
                        <span className="text-sm text-muted-foreground">
                            Page {currentPage + 1} of {totalPages}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
                            disabled={currentPage === 0 || isLoadingTickets}
                        >
                            Previous
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))}
                            disabled={currentPage >= totalPages - 1 || isLoadingTickets}
                        >
                            Next
                        </Button>
                    </div>
                )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Ticket Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create New Support Ticket</DialogTitle>
            <DialogDescription>Describe your issue or request below.</DialogDescription>
          </DialogHeader>
          <Form {...createTicketForm}>
            <form onSubmit={createTicketForm.handleSubmit(onCreateTicketSubmit)} className="space-y-4 py-4">
              <FormField control={createTicketForm.control} name="title" render={({ field }) => (
                <FormItem><FormLabel>Title</FormLabel><FormControl><Input placeholder="e.g., Leaking tap in kitchen" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={createTicketForm.control} name="category" render={({ field }) => (
                <FormItem><FormLabel>Category</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="PLUMBING">Plumbing</SelectItem>
                      <SelectItem value="ELECTRICAL">Electrical</SelectItem>
                      <SelectItem value="GENERAL_MAINTENANCE">General Maintenance</SelectItem>
                      <SelectItem value="BILLING_QUERY">Billing Query</SelectItem>
                      <SelectItem value="OTHER">Other</SelectItem>
                    </SelectContent>
                  </Select><FormMessage />
                </FormItem>
              )} />
              <FormField control={createTicketForm.control} name="priority" render={({ field }) => (
                <FormItem><FormLabel>Priority</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select priority" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="URGENT">Urgent</SelectItem>
                    </SelectContent>
                  </Select><FormMessage />
                </FormItem>
              )} />
              <FormField control={createTicketForm.control} name="description" render={({ field }) => (
                <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea placeholder="Please provide as much detail as possible..." {...field} rows={5} /></FormControl><FormMessage /></FormItem>
              )} />
              <DialogFooter>
                <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                <Button type="submit" disabled={createTicketMutation.isPending}>
                  {createTicketMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Submit Ticket
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* View Ticket Details & Comments Modal */}
      <Dialog open={!!viewingTicketId} onOpenChange={(open) => !open && setViewingTicketId(null)}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{viewingTicket?.title ?? 'Loading ticket...'}</DialogTitle>
            {viewingTicket && (
              <DialogDescription className="text-xs">
                ID: {viewingTicket.id} | Status: <Badge variant={getStatusBadgeVariant(viewingTicket.status)}>{viewingTicket.status}</Badge> | Priority: <Badge variant={getPriorityBadgeVariant(viewingTicket.priority)} className="px-1 py-0 text-[10px]">{viewingTicket.priority}</Badge>
                <br />
                Category: {viewingTicket.category} | Created: {formatDate(viewingTicket.createdAt)}
                {viewingTicket.assignedStaffName && ` | Assigned to: ${viewingTicket.assignedStaffName}`}
              </DialogDescription>
            )}
          </DialogHeader>
          {isLoadingViewingTicket && <div className="text-center p-4"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>}
          {viewingTicket && (
            <>
              <div className="py-4 space-y-2 overflow-y-auto flex-grow">
                <Card className="bg-muted/50">
                  <CardHeader className="pb-1 pt-2"><CardTitle className="text-sm">Issue Description</CardTitle></CardHeader>
                  <CardContent className="text-sm pt-0 pb-2">{viewingTicket.description}</CardContent>
                </Card>
                
                <h4 className="text-md font-semibold pt-2">Comments ({viewingTicket.comments?.length ?? 0})</h4>
                <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                  {viewingTicket.comments?.map(comment => (
                    <div key={comment.id} className="text-sm p-2 border rounded-md bg-card">
                      <p className="font-semibold">{comment.commenterName} <span className="text-xs text-muted-foreground">({formatDate(comment.createdAt)})</span></p>
                      <p className="mt-1 whitespace-pre-wrap">{comment.text}</p>
                    </div>
                  ))}
                  {(!viewingTicket.comments || viewingTicket.comments.length === 0) && (
                    <p className="text-xs text-muted-foreground italic">No comments yet.</p>
                  )}
                </div>
              </div>
              {(viewingTicket.status === 'OPEN' || viewingTicket.status === 'IN_PROGRESS' || viewingTicket.status === 'RESOLVED') && (
                <Form {...addCommentForm}>
                  <form onSubmit={addCommentForm.handleSubmit(onAddCommentSubmit)} className="space-y-3 pt-2 border-t">
                    <FormField control={addCommentForm.control} name="text" render={({ field }) => (
                      <FormItem><FormLabel className="text-sm">Add a Comment</FormLabel><FormControl><Textarea placeholder="Type your reply or update..." {...field} rows={3} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <Button type="submit" size="sm" disabled={addCommentMutation.isPending}>
                      {addCommentMutation.isPending && <Loader2 className="mr-2 h-3 w-3 animate-spin" />} Post Comment
                    </Button>
                  </form>
                </Form>
              )}
            </>
          )}
           <DialogFooter className="mt-auto pt-4">
             <Button type="button" variant="outline" onClick={() => setViewingTicketId(null)}>Close</Button>
           </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
