import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { normalizePage, type Page } from '@/lib/api/page';
import { cleanParams } from '@/lib/api/resource';
import { keys, useAppMutation } from '@/lib/query';
import type { SupportTicket, TicketCategory, TicketPriority, TicketStatus } from '@/types/api';

export interface TicketSearch {
  page: number;
  size: number;
  status?: TicketStatus;
  residentName?: string;
  assignedStaffName?: string;
}

export const supportApi = {
  list: async (p: TicketSearch) =>
    normalizePage((await api.get<Page<SupportTicket>>('/support-tickets', { params: cleanParams({ ...p, sort: 'updatedAt,desc' }) })).data),
  mine: async (page: number, size = 10) =>
    normalizePage((await api.get<Page<SupportTicket>>('/support-tickets/my-tickets', { params: { page, size, sort: 'updatedAt,desc' } })).data),
  get: async (id: string) => (await api.get<SupportTicket>(`/support-tickets/${id}`)).data,
  create: async (body: { title: string; description: string; category: TicketCategory; priority: TicketPriority }) =>
    (await api.post<SupportTicket>('/support-tickets', body)).data,
  comment: async ({ id, text }: { id: string; text: string }) => (await api.post<SupportTicket>(`/support-tickets/${id}/comments`, { text })).data,
  setStatus: async ({ id, status }: { id: string; status: TicketStatus }) =>
    (await api.put<SupportTicket>(`/support-tickets/${id}/status`, { status })).data,
  assign: async ({ id, staffUserId }: { id: string; staffUserId: string }) =>
    (await api.put<SupportTicket>(`/support-tickets/${id}/assign`, { staffUserId })).data,
};

export const useTickets = (p: TicketSearch) => useQuery({ queryKey: keys.tickets.list(p), queryFn: () => supportApi.list(p), placeholderData: (prev) => prev });
export const useMyTickets = (page: number) => useQuery({ queryKey: keys.tickets.mine(page), queryFn: () => supportApi.mine(page), placeholderData: (prev) => prev });
export const useTicket = (id: string | null) => useQuery({ queryKey: keys.tickets.detail(id), queryFn: () => supportApi.get(id!), enabled: !!id });

export function useTicketMutations() {
  const invalidate = [keys.tickets.all];
  return {
    create: useAppMutation({ mutationFn: supportApi.create, success: 'Request submitted', successDescription: 'The society office will reply here.', error: 'Could not submit the request', invalidate }),
    comment: useAppMutation({ mutationFn: supportApi.comment, success: 'Comment added', error: 'Could not add the comment', invalidate }),
    setStatus: useAppMutation({ mutationFn: supportApi.setStatus, success: (t) => `Ticket marked ${t.status.replace(/_/g, ' ').toLowerCase()}`, error: 'Could not update the status', invalidate }),
    assign: useAppMutation({ mutationFn: supportApi.assign, success: (t) => `Assigned to ${t.assignedStaffName ?? 'staff'}`, error: 'Could not assign the ticket', invalidate }),
  };
}

export const CATEGORIES: { value: TicketCategory; label: string }[] = [
  { value: 'PLUMBING', label: 'Plumbing' },
  { value: 'ELECTRICAL', label: 'Electrical' },
  { value: 'GENERAL_MAINTENANCE', label: 'General maintenance' },
  { value: 'BILLING_QUERY', label: 'Billing query' },
  { value: 'OTHER', label: 'Other' },
];
export const PRIORITIES: { value: TicketPriority; label: string }[] = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'URGENT', label: 'Urgent' },
];
export const STATUSES: { value: TicketStatus; label: string }[] = [
  { value: 'OPEN', label: 'Open' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CLOSED', label: 'Closed' },
];
