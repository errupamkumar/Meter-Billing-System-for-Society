'use client';

import * as React from 'react';
import { LifeBuoy, MessageSquare, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/primitives';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DataTable, Pagination, Toolbar, type Column } from '@/components/shared/data-table';
import { PageHeader, Section } from '@/components/shared/page';
import { StatusBadge, TICKET_PRIORITY, TICKET_STATUS } from '@/components/shared/status';
import { formatRelative, humanize } from '@/lib/format';
import { useSession } from '@/lib/auth/session';
import type { SupportTicket, TicketStatus } from '@/types/api';
import { useUsersByRole } from '@/features/people/api';
import { STATUSES, useTicketMutations, useTickets } from './api';
import { TicketDialog } from './ticket-dialog';

function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function SupportDeskPage() {
  const session = useSession();
  // The assign endpoint (and the staff list it needs) is admin-only on the server.
  const canAssign = session?.role === 'admin';
  const [page, setPage] = React.useState(0);
  const [status, setStatusRaw] = React.useState<'ALL' | TicketStatus>('ALL');
  const [resident, setResidentRaw] = React.useState('');
  const [staffName, setStaffNameRaw] = React.useState('');
  // Every filter change returns to the first page.
  const resetting = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(0);
  };
  const setStatus = resetting(setStatusRaw);
  const setResident = resetting(setResidentRaw);
  const setStaffName = resetting(setStaffNameRaw);
  const [viewing, setViewing] = React.useState<string | null>(null);
  const [assigning, setAssigning] = React.useState<SupportTicket | null>(null);
  const [assignee, setAssignee] = React.useState<string>();
  const residentQ = useDebounced(resident.trim());
  const staffQ = useDebounced(staffName.trim());

  const tickets = useTickets({ page, size: 10, status: status === 'ALL' ? undefined : status, residentName: residentQ || undefined, assignedStaffName: staffQ || undefined });
  const staff = useUsersByRole(['STAFF', 'ADMIN'], canAssign && !!assigning);
  const { assign } = useTicketMutations();

  const columns: Column<SupportTicket>[] = [
    {
      key: 'title',
      header: 'Request',
      cell: (t) => (
        <button type="button" onClick={() => setViewing(t.id)} className="flex flex-col text-left">
          <span className="font-medium hover:underline">{t.title}</span>
          <span className="line-clamp-1 max-w-md text-xs text-muted-foreground">{t.description}</span>
        </button>
      ),
    },
    { key: 'resident', header: 'Resident', cell: (t) => t.residentName },
    { key: 'category', header: 'Category', cell: (t) => <span className="text-subtle">{humanize(t.category)}</span> },
    { key: 'priority', header: 'Priority', cell: (t) => <StatusBadge map={TICKET_PRIORITY} value={t.priority} /> },
    { key: 'status', header: 'Status', cell: (t) => <StatusBadge map={TICKET_STATUS} value={t.status} /> },
    { key: 'assignee', header: 'Assigned to', cell: (t) => t.assignedStaffName ?? <span className="text-muted-foreground">Unassigned</span> },
    { key: 'updated', header: 'Updated', cell: (t) => <span className="whitespace-nowrap text-subtle">{formatRelative(t.updatedAt)}</span> },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (t) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={() => setViewing(t.id)}>
            <MessageSquare /> Open
          </Button>
          {canAssign && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setAssigning(t);
                setAssignee(t.assignedStaffUserId ?? undefined);
              }}
            >
              <UserRound /> Assign
            </Button>
          )}
        </div>
      ),
    },
  ];

  const filtered = status !== 'ALL' || !!resident || !!staffName;
  return (
    <>
      <PageHeader title="Support tickets" description="Requests raised by residents. Reply, update the status and resolve." />
      <Section flush>
        <Toolbar className="sm:items-end">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="t-status">Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
              <SelectTrigger id="t-status" className="sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                {STATUSES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="t-resident">Resident</Label>
            <Input id="t-resident" value={resident} onChange={(e) => setResident(e.target.value)} placeholder="Name" className="sm:w-48" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="t-staff">Assigned to</Label>
            <Input id="t-staff" value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder="Staff name" className="sm:w-48" />
          </div>
          <span className="text-[13px] text-muted-foreground sm:ml-auto tabular">{tickets.data?.totalElements ?? 0} tickets</span>
        </Toolbar>
        <DataTable
          caption="Support tickets"
          columns={columns}
          rows={tickets.data?.content}
          getRowId={(t) => t.id}
          loading={tickets.isLoading}
          error={tickets.error}
          onRetry={tickets.refetch}
          empty={{ icon: LifeBuoy, title: filtered ? 'No tickets match these filters' : 'No support tickets yet' }}
        />
        <Pagination page={page} totalPages={tickets.data?.totalPages ?? 0} totalElements={tickets.data?.totalElements} onPageChange={setPage} disabled={tickets.isFetching} />
      </Section>

      <TicketDialog ticketId={viewing} onClose={() => setViewing(null)} staffView />

      <Dialog open={!!assigning} onOpenChange={(o) => !o && setAssigning(null)}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Assign ticket</DialogTitle>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-1.5 pb-5">
            <p className="mb-2 text-[13px] text-subtle">{assigning?.title}</p>
            <Label htmlFor="assignee">Staff member</Label>
            <Select value={assignee ?? ''} onValueChange={setAssignee}>
              <SelectTrigger id="assignee">
                <SelectValue placeholder={staff.isLoading ? 'Loading staff' : 'Select a staff member'} />
              </SelectTrigger>
              <SelectContent>
                {(staff.data ?? []).map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name} · {humanize(u.role)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setAssigning(null)}>
              Cancel
            </Button>
            <Button
              disabled={!assignee}
              loading={assign.isPending}
              onClick={() => assigning && assignee && assign.mutate({ id: assigning.id, staffUserId: assignee }, { onSuccess: () => setAssigning(null) })}
            >
              Assign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
