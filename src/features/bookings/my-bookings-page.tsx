'use client';

import * as React from 'react';
import { CalendarCheck, Ban } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/primitives';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DataTable, type Column } from '@/components/shared/data-table';
import { PageHeader, Section } from '@/components/shared/page';
import { BOOKING_STATUS, StatusBadge } from '@/components/shared/status';
import { formatCurrency, formatDateTime, toNumber } from '@/lib/format';
import type { AmenityBooking } from '@/types/api';
import { useAmenities, useBookingMutations, useMyBookings } from './api';

export function MyBookingsPage() {
  const amenities = useAmenities();
  const bookings = useMyBookings();
  const { book, cancel } = useBookingMutations();
  const [amenityId, setAmenityId] = React.useState('');
  const [startAt, setStartAt] = React.useState('');
  const [endAt, setEndAt] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const selected = amenities.data?.find((a) => a.id === amenityId);
  const endBeforeStart = !!startAt && !!endAt && endAt <= startAt;
  const canSubmit = !!amenityId && !!startAt && !!endAt && !endBeforeStart && !book.isPending;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    // datetime-local gives yyyy-MM-ddTHH:mm, which the backend's LocalDateTime accepts (as in v1)
    book.mutate(
      { amenityId, startAt, endAt, notes },
      {
        onSuccess: () => {
          setStartAt('');
          setEndAt('');
          setNotes('');
        },
      },
    );
  };

  const amenityName = (id: string) => amenities.data?.find((a) => a.id === id)?.name ?? id;
  const rows = [...(bookings.data ?? [])].sort((a, b) => b.startAt.localeCompare(a.startAt));
  const columns: Column<AmenityBooking>[] = [
    { key: 'amenity', header: 'Amenity', cell: (b) => <span className="font-medium">{amenityName(b.amenityId)}</span> },
    { key: 'start', header: 'From', cell: (b) => <span className="whitespace-nowrap">{formatDateTime(b.startAt)}</span> },
    { key: 'end', header: 'To', cell: (b) => <span className="whitespace-nowrap">{formatDateTime(b.endAt)}</span> },
    { key: 'fee', header: 'Fee', align: 'right', cell: (b) => ((toNumber(b.fee) ?? 0) > 0 ? formatCurrency(b.fee) : 'Free') },
    { key: 'status', header: 'Status', cell: (b) => <StatusBadge map={BOOKING_STATUS} value={b.status} /> },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (b) =>
        b.status === 'PENDING' || b.status === 'APPROVED' ? (
          <Button size="sm" variant="ghost" onClick={() => cancel.mutate(b.id)} disabled={cancel.isPending}>
            <Ban /> Cancel
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader title="Amenities" description="Book the clubhouse, gym and other shared spaces." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <Section title="New booking">
          <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="b-amenity">Amenity</Label>
              <Select value={amenityId} onValueChange={setAmenityId}>
                <SelectTrigger id="b-amenity">
                  <SelectValue placeholder={amenities.isLoading ? 'Loading' : 'Select an amenity'} />
                </SelectTrigger>
                <SelectContent>
                  {(amenities.data ?? [])
                    .filter((a) => a.active)
                    .map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name}
                        {(toNumber(a.fee) ?? 0) > 0 ? ` · ${formatCurrency(a.fee)}` : ''}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              {selected && (
                <p className="text-xs text-muted-foreground">
                  {selected.requiresApproval ? 'Needs approval from the society office.' : 'Confirmed instantly.'}
                  {selected.advanceBookingDays > 0 && ` Book up to ${selected.advanceBookingDays} days ahead.`}
                </p>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="b-start">From</Label>
                <Input id="b-start" type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="b-end">To</Label>
                <Input id="b-end" type="datetime-local" value={endAt} min={startAt || undefined} onChange={(e) => setEndAt(e.target.value)} aria-invalid={endBeforeStart || undefined} />
                {endBeforeStart && <p className="text-xs text-destructive">End must be after the start</p>}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="b-notes">Notes</Label>
              <Textarea id="b-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Birthday party, about 30 guests" />
            </div>
            <Button type="submit" disabled={!canSubmit} loading={book.isPending} className="self-start">
              Request booking
            </Button>
          </form>
        </Section>
        <Section title="My bookings" flush>
          <DataTable
            caption="My bookings"
            columns={columns}
            rows={rows}
            getRowId={(b) => b.id}
            loading={bookings.isLoading}
            error={bookings.error}
            onRetry={bookings.refetch}
            empty={{ icon: CalendarCheck, title: 'No bookings yet' }}
          />
        </Section>
      </div>
    </>
  );
}
