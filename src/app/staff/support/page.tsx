// @ts-nocheck
'use client';

import { useState, useEffect, useMemo } from 'react';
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
import { LifeBuoy, MessageSquare, Loader2, Filter, Search, User, Edit, Send } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format, parseISO, isValid } from 'date-fns';
import type { UserDto } from '@/types/dto'; // For staff list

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

interface UpdateSupportTicketStatusDto {
    status: SupportTicketDto['status'];
}

interface AssignSupportTicketDto {
    staffUserId: string;
}

// --- Zod Schemas ---
const addCommentSchema = z.object({
  text: z.string().min(1, "Comment cannot be empty.").max(2000, "Comment is too long."),
});
type AddCommentFormValues = z.infer<typeof addCommentSchema>;

// --- React Query Functions ---
const fetchAllTickets = async (params: {
    page: number;
    size: number;
    status?: SupportTicketDto['status'] | 'ALL';
    residentName?: string;
    assignedStaffName?: string;
}): Promise<{ content: SupportTicketDto[], totalPages: number, totalElements: number, number: number }> => {
  const queryParams = new URLSearchParams({
      page: params.page.toString(),
      size: params.size.toString(),
      sort: 'updatedAt,desc'
  });
  if (params.status && params.status !== 'ALL') queryParams.append('status', params.status);
  if (params.residentName) queryParams.append('residentName', params.residentName);
  if (params.assignedStaffName) queryParams.append('assignedStaffName', params.assignedStaffName);

  const { data } = await api.get('/support-tickets', { params: queryParams });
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

const updateTicketStatusMutationFn = async (params: { ticketId: string; statusData: UpdateSupportTicketStatusDto }): Promise<SupportTicketDto> => {
  const { ticketId, statusData } = params;
  const { data } = await api.put<SupportTicketDto>(`/support-tickets/${ticketId}/status`, statusData);
  return data;
};

const assignTicketMutationFn = async (params: {ticketId: string; assignData: AssignSupportTicketDto}): Promise<SupportTicketDto> => {
    const {ticketId, assignData} = params;
    const { data } = await api.put<SupportTicketDto>(`/support-tickets/${ticketId}/assign`, assignData);
    return data;
}

const fetchStaffUsers = async (): Promise<UserDto[]> => {
    const { data } = await api.get<UserDto[]>('/users'); // Assuming this fetches all users
    return data.filter(user => user.role === 'STAFF' || user.role === 'ADMIN');
};

export default function StaffSupportPage() {
  const queryClient = useQueryClient();
  const [viewingTicketId, setViewingTicketId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 10;

  // Filters
  const [filterStatus, setFilterStatus] = useState<SupportTicketDto['status'] | 'ALL'>('ALL');
  const [filterResidentName, setFilterResidentName] = useState('');
  const [filterAssignedStaffName, setFilterAssignedStaffName] = useState('');
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [ticketToAssign, setTicketToAssign] = useState<SupportTicketDto | null>(null);
  const [selectedStaffToAssign, setSelectedStaffToAssign] = useState<string | undefined>(undefined);


  const addCommentForm = useForm<AddCommentFormValues>({
    resolver: zodResolver(addCommentSchema),
    defaultValues: { text: '' },
  });

  const queryParams = useMemo(() => ({
      page: currentPage,
      size: pageSize,
      status: filterStatus,
      residentName: filterResidentName || undefined,
      assignedStaffName: filterAssignedStaffName || undefined,
  }), [currentPage, pageSize, filterStatus, filterResidentName, filterAssignedStaffName]);

  const { data: ticketsPage, isLoading: isLoadingTickets, error: ticketsError, refetch: refetchTickets } = useQuery({
    queryKey: ['allSupportTickets', queryParams],
    queryFn: () => fetchAllTickets(queryParams),
    keepPreviousData: true,
  });

  const { data: viewingTicket, isLoading: isLoadingViewingTicket } = useQuery({
    queryKey: ['supportTicketDetails', viewingTicketId],
    queryFn: () => fetchTicketDetails(viewingTicketId!),
    enabled: !!viewingTicketId,
  });

  const { data: staffUsers = [], isLoading: isLoadingStaffUsers } = useQuery<UserDto[]>({
    queryKey: ['staffUsersForAssignment'],
    queryFn: fetchStaffUsers,
  });


  const addCommentMutation = useMutation({
    mutationFn: addCommentMutationFn,
    onSuccess: (updatedTicket) => {
      toast({ title: 'Comment Added' });
      queryClient.setQueryData(['supportTicketDetails', updatedTicket.id], updatedTicket);
      queryClient.invalidateQueries({ queryKey: ['allSupportTickets'] });
      addCommentForm.reset();
    },
    onError: (error: any) => {
      toast({ title: 'Error Adding Comment', description: error.response?.data?.message || error.message, variant: 'destructive' });
    },
  });

  const updateStatusMutation = useMutation({
      mutationFn: updateTicketStatusMutationFn,
      onSuccess: (updatedTicket) => {
          toast({title: 'Ticket Status Updated'});
          queryClient.setQueryData(['supportTicketDetails', updatedTicket.id], updatedTicket);
          queryClient.invalidateQueries({queryKey: ['allSupportTickets']});
          if (viewingTicketId === updatedTicket.id) {
              setViewingTicketId(null); // Close modal if open, or update its data
              setViewingTicketId(updatedTicket.id); // Reopen with new data
          }
      },
      onError: (error: any) => {
          toast({title: 'Error Updating Status', description: error.response?.data?.message || error.message, variant: 'destructive'});
      }
  });

  const assignTicketMutation = useMutation({
      mutationFn: assignTicketMutationFn,
      onSuccess: (updatedTicket) => {
          toast({title: 'Ticket Assigned'});
          queryClient.setQueryData(['supportTicketDetails', updatedTicket.id], updatedTicket);
          queryClient.invalidateQueries({queryKey: ['allSupportTickets']});
          setShowAssignModal(false);
          setTicketToAssign(null);
          setSelectedStaffToAssign(undefined);
      },
      onError: (error: any) => {
          toast({title: 'Error Assigning Ticket', description: error.response?.data?.message || error.message, variant: 'destructive'});
      }
  });

  const onAddCommentSubmit = (values: AddCommentFormValues) => {
    if (!viewingTicketId) return;
    addCommentMutation.mutate({ ticketId: viewingTicketId, commentData: values });
  };

  const handleUpdateStatus = (ticketId: string, newStatus: SupportTicketDto['status']) => {
      updateStatusMutation.mutate({ticketId, statusData: {status: newStatus}});
  };

  const openAssignModal = (ticket: SupportTicketDto) => {
      setTicketToAssign(ticket);
      setSelectedStaffToAssign(ticket.assignedStaffUserId || undefined);
      setShowAssignModal(true);
  }

  const handleAssignTicket = () => {
      if (!ticketToAssign || !selectedStaffToAssign) {
          toast({title: "Selection Missing", description: "Please select a staff member to assign.", variant: "destructive"});
          return;
      }
      assignTicketMutation.mutate({ticketId: ticketToAssign.id, assignData: {staffUserId: selectedStaffToAssign}});
  }

  const formatDate = (dateString?: string) => {
    if (!dateString || !isValid(parseISO(dateString))) return 'N/A';
    return format(parseISO(dateString), 'PPpp');
  };

  const getStatusBadgeVariant = (status?: SupportTicketDto['status']): 'default' | 'secondary' | 'outline' | 'destructive' => {
    switch (status) {
      case 'OPEN': return 'default';
      case 'IN_PROGRESS': return 'secondary';
      case 'RESOLVED': return 'outline';
      case 'CLOSED': return 'destructive';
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
      <h1 className="text-3xl font-bold flex items-center gap-2"><LifeBuoy /> Manage Support Tickets</h1>
      <p className="text-muted-foreground">View, assign, and resolve resident support requests.</p>

      <Card>
        <CardHeader>
            <CardTitle className="flex items-center gap-2"><Filter className="h-5 w-5"/> Filters</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input placeholder="Filter by Resident Name..." value={filterResidentName} onChange={e => setFilterResidentName(e.target.value)} />
            <Input placeholder="Filter by Assigned Staff..." value={filterAssignedStaffName} onChange={e => setFilterAssignedStaffName(e.target.value)} />
            <Select value={filterStatus} onValueChange={(val) => setFilterStatus(val as SupportTicketDto['status'] | 'ALL')}>
                <SelectTrigger><SelectValue placeholder="Filter by Status" /></SelectTrigger>
                <SelectContent>
                    <SelectItem value="ALL">All Statuses</SelectItem>
                    <SelectItem value="OPEN">Open</SelectItem>
                    <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                    <SelectItem value="RESOLVED">Resolved</SelectItem>
                    <SelectItem value="CLOSED">Closed</SelectItem>
                </SelectContent>
            </Select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Support Tickets</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoadingTickets && <div className="text-center p-4"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>}
          {ticketsError && <p className="text-destructive">Error loading tickets: {ticketsError.message}</p>}
          {!isLoadingTickets && !ticketsError && tickets.length === 0 && (
            <p className="text-muted-foreground text-center py-4">No support tickets found matching criteria.</p>
          )}
          {!isLoadingTickets && !ticketsError && tickets.length > 0 && (
            <div className="space-y-4">
              {tickets.map(ticket => (
                <Card key={ticket.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle className="text-lg">{ticket.title}</CardTitle>
                            <CardDescription className="text-xs">
                                ID: {ticket.id} | By: {ticket.residentName} | Category: {ticket.category}
                            </CardDescription>
                        </div>
                        <div className="text-right space-y-1">
                            <Badge variant={getStatusBadgeVariant(ticket.status)}>{ticket.status}</Badge>
                            <Badge variant={getPriorityBadgeVariant(ticket.priority)} className="block text-[10px]">{ticket.priority}</Badge>
                        </div>
                    </div>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground pt-0 pb-3">
                    <p className="line-clamp-2">{ticket.description}</p>
                     <div className="text-xs mt-1">
                        Created: {formatDate(ticket.createdAt)} | Last Updated: {formatDate(ticket.updatedAt)}
                        {ticket.assignedStaffName && ` | Assigned to: ${ticket.assignedStaffName}`}
                     </div>
                  </CardContent>
                  <CardFooter className="gap-2">
                    <Button variant="outline" size="sm" onClick={() => setViewingTicketId(ticket.id)}>
                      <MessageSquare className="mr-2 h-4 w-4" /> View & Comment
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => openAssignModal(ticket)} disabled={assignTicketMutation.isPending}>
                        <User className="mr-2 h-4 w-4"/> Assign
                    </Button>
                  </CardFooter>
                </Card>
              ))}
              {totalPages > 1 && (
                <div className="flex items-center justify-end space-x-2 pt-4">
                    <span className="text-sm text-muted-foreground">Page {currentPage + 1} of {totalPages}</span>
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(0, p - 1))} disabled={currentPage === 0 || isLoadingTickets}>Previous</Button>
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))} disabled={currentPage >= totalPages - 1 || isLoadingTickets}>Next</Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Ticket & Comments Modal */}
      <Dialog open={!!viewingTicketId} onOpenChange={(open) => !open && setViewingTicketId(null)}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{viewingTicket?.title ?? 'Loading ticket...'}</DialogTitle>
             {viewingTicket && (
              <DialogDescription className="text-xs">
                ID: {viewingTicket.id} | By: {viewingTicket.residentName} | Priority: <Badge variant={getPriorityBadgeVariant(viewingTicket.priority)} className="px-1 py-0 text-[10px]">{viewingTicket.priority}</Badge>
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
                    <CardHeader className="pb-1 pt-2 flex flex-row justify-between items-center">
                        <CardTitle className="text-sm">Issue Description</CardTitle>
                        <Select value={viewingTicket.status} onValueChange={(newStatus) => handleUpdateStatus(viewingTicket.id, newStatus as SupportTicketDto['status'])} >
                            <SelectTrigger className="h-8 w-[150px] text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="OPEN">Open</SelectItem>
                                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                                <SelectItem value="RESOLVED">Resolved</SelectItem>
                                <SelectItem value="CLOSED">Closed</SelectItem>
                            </SelectContent>
                        </Select>
                    </CardHeader>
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
            </>
          )}
           <DialogFooter className="mt-auto pt-4">
             <Button type="button" variant="outline" onClick={() => setViewingTicketId(null)}>Close</Button>
           </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Ticket Modal */}
      <Dialog open={showAssignModal} onOpenChange={setShowAssignModal}>
          <DialogContent>
              <DialogHeader>
                  <DialogTitle>Assign Ticket {ticketToAssign?.id}</DialogTitle>
                  <DialogDescription>Assign this ticket to a staff member.</DialogDescription>
              </DialogHeader>
              <div className="py-4 space-y-4">
                  <Select value={selectedStaffToAssign} onValueChange={setSelectedStaffToAssign} disabled={isLoadingStaffUsers}>
                      <SelectTrigger><SelectValue placeholder={isLoadingStaffUsers? "Loading staff..." : "Select staff member..."}/></SelectTrigger>
                      <SelectContent>
                          {staffUsers.map(staff => (
                              <SelectItem key={staff.id} value={staff.id}>{staff.name} ({staff.email})</SelectItem>
                          ))}
                      </SelectContent>
                  </Select>
              </div>
              <DialogFooter>
                  <Button variant="outline" onClick={() => setShowAssignModal(false)}>Cancel</Button>
                  <Button onClick={handleAssignTicket} disabled={assignTicketMutation.isPending || !selectedStaffToAssign}>
                      {assignTicketMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Assign Ticket
                  </Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>
    </div>
  );
}
