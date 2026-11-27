'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CalendarCheck, Check, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CheckboxField, NumberField, TextField } from '@/components/ui/form';
import { Badge } from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/shared/data-table';
import { FormDialog } from '@/components/shared/dialogs';
import { PageHeader, Section } from '@/components/shared/page';
import { formatCurrency, formatDateTime, toNumber } from '@/lib/format';
import type { Amenity, AmenityBooking } from '@/types/api';
import { useAmenities, useBookingMutations, usePendingBookings, useResidentNames } from './api';

const schema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  category: z.string().optional(),
  fee: z.number({ error: 'Enter the fee (0 for free)' }).min(0, 'Fee cannot be negative'),
  maxConcurrentBookings: z.number({ error: 'Enter a number' }).int().min(1, 'At least 1'),
  advanceBookingDays: z.number({ error: 'Enter a number' }).int().min(0, 'Use 0 or more'),
  requiresApproval: z.boolean(),
});
type Values = z.infer<typeof schema>;
// v1 defaults
const blank: Values = { name: '', category: '', fee: 0, maxConcurrentBookings: 1, advanceBookingDays: 30, requiresApproval: true };

export function BookingsAdminPage() {
  const amenities = useAmenities();
  const pending = usePendingBookings();
  const names = useResidentNames((pending.data ?? []).map((b) => b.userId));
  const { createAmenity, decide } = useBookingMutations();
  const [open, setOpen] = React.useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: blank });
  const amenityName = (id: string) => amenities.data?.find((a) => a.id === id)?.name ?? id;

  const pendingColumns: Column<AmenityBooking>[] = [
    { key: 'amenity', header: 'Amenity', cell: (b) => <span className="font-medium">{amenityName(b.amenityId)}</span> },
    { key: 'resident', header: 'Resident', cell: (b) => names.get(b.userId) ?? <span className="font-mono text-xs text-muted-foreground">{b.userId.slice(0, 8)}</span> },
    { key: 'when', header: 'When', cell: (b) => <span className="whitespace-nowrap">{formatDateTime(b.startAt)} – {formatDateTime(b.endAt).split(', ')[1]}</span> },
    { key: 'fee', header: 'Fee', align: 'right', cell: (b) => ((toNumber(b.fee) ?? 0) > 0 ? formatCurrency(b.fee) : 'Free') },
    { key: 'notes', header: 'Notes', cell: (b) => <span className="text-xs text-muted-foreground">{b.notes || '—'}</span> },
    {
      key: 'decide',
      header: <span className="sr-only">Decision</span>,
      align: 'right',
      cell: (b) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="secondary" onClick={() => decide.mutate({ id: b.id, approve: true })} disabled={decide.isPending} aria-label="Approve booking">
            <Check /> Approve
          </Button>
          <Button size="sm" variant="destructive-ghost" onClick={() => decide.mutate({ id: b.id, approve: false })} disabled={decide.isPending} aria-label="Reject booking">
            <X /> Reject
          </Button>
        </div>
      ),
    },
  ];

  const amenityColumns: Column<Amenity>[] = [
    { key: 'name', header: 'Amenity', cell: (a) => <span className="font-medium">{a.name}</span> },
    { key: 'category', header: 'Category', cell: (a) => <span className="text-subtle">{a.category ?? '—'}</span> },
    { key: 'fee', header: 'Fee', align: 'right', cell: (a) => ((toNumber(a.fee) ?? 0) > 0 ? formatCurrency(a.fee) : 'Free') },
    { key: 'capacity', header: 'At once', align: 'right', cell: (a) => a.maxConcurrentBookings },
    { key: 'advance', header: 'Book ahead', align: 'right', cell: (a) => `${a.advanceBookingDays} days` },
    { key: 'approval', header: 'Approval', cell: (a) => (a.requiresApproval ? 'Required' : 'Automatic') },
    { key: 'status', header: 'Status', cell: (a) => <Badge tone={a.active ? 'success' : 'neutral'}>{a.active ? 'Active' : 'Inactive'}</Badge> },
  ];

  return (
    <>
      <PageHeader
        title="Bookings"
        description="Approve resident requests for shared amenities and manage what can be booked."
        actions={
          <Button onClick={() => { form.reset(blank); setOpen(true); }}>
            <Plus /> Add amenity
          </Button>
        }
      />
      <div className="flex flex-col gap-6">
        <Section title="Waiting for approval" description={`${pending.data?.length ?? 0} requests`} flush>
          <DataTable
            caption="Pending bookings"
            columns={pendingColumns}
            rows={pending.data}
            getRowId={(b) => b.id}
            loading={pending.isLoading}
            error={pending.error}
            onRetry={pending.refetch}
            empty={{ icon: CalendarCheck, title: 'No requests waiting' }}
          />
        </Section>
        <Section title="Amenities" flush>
          <DataTable caption="Amenities" columns={amenityColumns} rows={amenities.data} getRowId={(a) => a.id} loading={amenities.isLoading} error={amenities.error} onRetry={amenities.refetch} empty={{ title: 'No amenities yet' }} />
        </Section>
      </div>

      <FormDialog open={open} onOpenChange={setOpen} title="Add amenity" form={form} onSubmit={(v) => createAmenity.mutate({ ...v, category: v.category || undefined, active: true }, { onSuccess: () => setOpen(false) })} submitLabel="Add amenity" pending={createAmenity.isPending}>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField<Values> name="name" label="Name" required placeholder="Clubhouse hall" />
          <TextField<Values> name="category" label="Category" placeholder="HALL, GYM, POOL" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField<Values> name="fee" label="Fee (₹)" min={0} />
          <NumberField<Values> name="maxConcurrentBookings" label="Bookings at once" min={1} step={1} />
          <NumberField<Values> name="advanceBookingDays" label="Book ahead (days)" min={0} step={1} />
        </div>
        <CheckboxField<Values> name="requiresApproval" label="Bookings need staff approval" />
      </FormDialog>
    </>
  );
}
