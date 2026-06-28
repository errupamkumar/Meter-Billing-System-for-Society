'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { CalendarCheck, Loader2, Ban } from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import type { Amenity, AmenityBooking, BookingStatus } from '@/types/modules';

const fmt = (s?: string | null) => {
  if (!s) return 'N/A';
  const d = parseISO(s);
  return isValid(d) ? format(d, 'MMM d, yyyy h:mm a') : 'Invalid';
};

const statusVariant = (s: BookingStatus): 'default' | 'secondary' | 'destructive' | 'outline' => {
  switch (s) {
    case 'APPROVED': return 'secondary';
    case 'PENDING': return 'default';
    case 'REJECTED':
    case 'CANCELLED': return 'destructive';
    default: return 'outline';
  }
};

export default function UserBookingsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [amenityId, setAmenityId] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [notes, setNotes] = useState('');

  const { data: amenities = [], isLoading: loadingAmenities } = useQuery<Amenity[]>({
    queryKey: ['amenities'],
    queryFn: async () => (await api.get<Amenity[]>('/amenities')).data,
  });

  const { data: bookings = [], isLoading: loadingBookings } = useQuery<AmenityBooking[]>({
    queryKey: ['myBookings'],
    queryFn: async () => (await api.get<AmenityBooking[]>('/bookings/my')).data,
  });

  const selectedAmenity = amenities.find((a) => a.id === amenityId);

  const bookMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/bookings', { amenityId, startAt, endAt, notes });
      return data;
    },
    onSuccess: () => {
      toast({ title: 'Booking submitted', description: 'You will be notified once it is reviewed.' });
      setStartAt(''); setEndAt(''); setNotes('');
      queryClient.invalidateQueries({ queryKey: ['myBookings'] });
    },
    onError: (err: any) => {
      toast({ title: 'Could not book', description: err?.response?.data?.message ?? err.message, variant: 'destructive' });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => (await api.put(`/bookings/${id}/cancel`)).data,
    onSuccess: () => {
      toast({ title: 'Booking cancelled' });
      queryClient.invalidateQueries({ queryKey: ['myBookings'] });
    },
    onError: (err: any) => {
      toast({ title: 'Could not cancel', description: err?.response?.data?.message ?? err.message, variant: 'destructive' });
    },
  });

  const canSubmit = amenityId && startAt && endAt && !bookMutation.isPending;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <CalendarCheck className="h-7 w-7" /> Amenities &amp; Bookings
      </h1>
      <p className="text-muted-foreground">Book the community hall, gym and other shared amenities.</p>

      <Card>
        <CardHeader>
          <CardTitle>New Booking</CardTitle>
          <CardDescription>Pick an amenity and a time window. Some require admin approval.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Amenity</Label>
              <Select value={amenityId} onValueChange={setAmenityId}>
                <SelectTrigger><SelectValue placeholder={loadingAmenities ? 'Loading…' : 'Select an amenity'} /></SelectTrigger>
                <SelectContent>
                  {amenities.filter((a) => a.active).map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}{Number(a.fee) > 0 ? ` — ₹${Number(a.fee).toFixed(0)}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedAmenity && (
                <p className="text-xs text-muted-foreground">
                  {selectedAmenity.requiresApproval ? 'Requires admin approval. ' : 'Auto-confirmed. '}
                  {selectedAmenity.advanceBookingDays > 0 && `Book up to ${selectedAmenity.advanceBookingDays} days ahead.`}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Birthday party" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="startAt">Start</Label>
              <Input id="startAt" type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endAt">End</Label>
              <Input id="endAt" type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} />
            </div>
          </div>
          <Button disabled={!canSubmit} onClick={() => bookMutation.mutate()}>
            {bookMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Request Booking
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>My Bookings</CardTitle>
          <CardDescription>Your amenity reservations.</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingBookings ? (
            <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Amenity</TableHead>
                    <TableHead>Start</TableHead>
                    <TableHead>End</TableHead>
                    <TableHead>Fee</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bookings.length > 0 ? bookings.map((b) => {
                    const amenity = amenities.find((a) => a.id === b.amenityId);
                    const cancellable = b.status === 'PENDING' || b.status === 'APPROVED';
                    return (
                      <TableRow key={b.id}>
                        <TableCell className="font-medium">{amenity?.name ?? b.amenityId}</TableCell>
                        <TableCell>{fmt(b.startAt)}</TableCell>
                        <TableCell>{fmt(b.endAt)}</TableCell>
                        <TableCell>{Number(b.fee) > 0 ? `₹${Number(b.fee).toFixed(0)}` : '—'}</TableCell>
                        <TableCell><Badge variant={statusVariant(b.status)}>{b.status}</Badge></TableCell>
                        <TableCell className="text-right">
                          {cancellable && (
                            <Button variant="outline" size="sm" onClick={() => cancelMutation.mutate(b.id)} disabled={cancelMutation.isPending}>
                              <Ban className="h-4 w-4 mr-1" /> Cancel
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  }) : (
                    <TableRow><TableCell colSpan={6} className="h-24 text-center">No bookings yet.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
