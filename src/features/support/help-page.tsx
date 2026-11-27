'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LifeBuoy, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SelectField, TextareaField, TextField } from '@/components/ui/form';
import { DataTable, Pagination, type Column } from '@/components/shared/data-table';
import { FormDialog } from '@/components/shared/dialogs';
import { PageHeader, Section } from '@/components/shared/page';
import { StatusBadge, TICKET_PRIORITY, TICKET_STATUS } from '@/components/shared/status';
import { formatRelative, humanize } from '@/lib/format';
import type { SupportTicket } from '@/types/api';
import { CATEGORIES, PRIORITIES, useMyTickets, useTicketMutations } from './api';
import { TicketDialog } from './ticket-dialog';

// v1 validation, unchanged.
const schema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(100, 'Title must be at most 100 characters'),
  description: z.string().trim().min(10, 'Describe the issue in at least 10 characters'),
  category: z.enum(['PLUMBING', 'ELECTRICAL', 'GENERAL_MAINTENANCE', 'BILLING_QUERY', 'OTHER'], { error: 'Select a category' }),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
});
type Values = z.infer<typeof schema>;
const blank: Values = { title: '', description: '', category: undefined as unknown as Values['category'], priority: 'MEDIUM' };

export function HelpPage() {
  const [page, setPage] = React.useState(0);
  const [open, setOpen] = React.useState(false);
  const [viewing, setViewing] = React.useState<string | null>(null);
  const tickets = useMyTickets(page);
  const { create } = useTicketMutations();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: blank });

  const columns: Column<SupportTicket>[] = [
    {
      key: 'title',
      header: 'Request',
      cell: (t) => (
        <button type="button" onClick={() => setViewing(t.id)} className="flex flex-col text-left">
          <span className="font-medium hover:underline">{t.title}</span>
          <span className="text-xs text-muted-foreground">{humanize(t.category)}</span>
        </button>
      ),
    },
    { key: 'priority', header: 'Priority', cell: (t) => <StatusBadge map={TICKET_PRIORITY} value={t.priority} /> },
    { key: 'status', header: 'Status', cell: (t) => <StatusBadge map={TICKET_STATUS} value={t.status} /> },
    { key: 'replies', header: 'Replies', align: 'right', cell: (t) => t.comments?.length ?? 0 },
    { key: 'updated', header: 'Updated', cell: (t) => <span className="text-subtle">{formatRelative(t.updatedAt)}</span> },
  ];

  return (
    <>
      <PageHeader
        title="Help"
        description="Report a problem or ask the society office a question. Replies appear on the request."
        actions={
          <Button onClick={() => { form.reset(blank); setOpen(true); }}>
            <Plus /> New request
          </Button>
        }
      />
      <Section flush>
        <DataTable
          caption="Your support requests"
          columns={columns}
          rows={tickets.data?.content}
          getRowId={(t) => t.id}
          loading={tickets.isLoading}
          error={tickets.error}
          onRetry={tickets.refetch}
          empty={{ icon: LifeBuoy, title: 'No requests yet', description: 'Plumbing, electrical, billing questions: raise them here.' }}
        />
        <Pagination page={page} totalPages={tickets.data?.totalPages ?? 0} totalElements={tickets.data?.totalElements} onPageChange={setPage} disabled={tickets.isFetching} />
      </Section>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="New request"
        form={form}
        onSubmit={(v) => create.mutate(v, { onSuccess: () => setOpen(false) })}
        submitLabel="Submit request"
        pending={create.isPending}
      >
        <TextField<Values> name="title" label="Title" required placeholder="Leaking tap in the kitchen" />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField<Values> name="category" label="Category" required options={CATEGORIES} />
          <SelectField<Values> name="priority" label="Priority" options={PRIORITIES} />
        </div>
        <TextareaField<Values> name="description" label="Description" required rows={5} placeholder="What happened, where, and since when" />
      </FormDialog>

      <TicketDialog ticketId={viewing} onClose={() => setViewing(null)} staffView={false} />
    </>
  );
}
