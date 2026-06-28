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
import { Checkbox } from '@/components/ui/checkbox';
import { CalendarCheck, Loader2, Check, X } from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import type { Amenity, AmenityBooking } from '@/types/modules';

const fmt = (s?: string | null) => {
  if (!s) return 'N/A';
  const d = parseISO(s);
  return isValid(d) ? format(d, 'MMM d, h:mm a') : 'Invalid';
};

export default function StaffBookingsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [fee, setFee] = useState('0');
  const [maxConcurrent, setMaxConcurrent] = useState('1');
  const [advanceDays, setAdvanceDays] = useState('30');
  const [requiresApproval, setRequiresApproval] = useState(true);

  const { data: amenities = [] } = useQuery<Amenity[]>({
    queryKey: ['amenities'],
    queryFn: async () => (await api.get<Amenity[]>('/amenities')).data,
  });

  const { data: pending = [], isLoading: loadingPending } = useQuery<AmenityBooking[]>({
    queryKey: ['pendingBookings'],
    queryFn: async () => (await api.get<AmenityBooking[]>('/bookings/pending')).data,
  });

  const createAmenity = useMutation({
    mutationFn: async () => (await api.post('/amenities', {
      name, category,
      fee: Number(fee),
      maxConcurrentBookings: Number(maxConcurrent),
      advanceBookingDays: Number(advanceDays),
      requiresApproval,
      active: true,
    })).data,
    onSuccess: () => {
      toast({ title: 'Amenity created' });
      setName(''); setCategory(''); setFee('0');
      queryClient.invalidateQueries({ queryKey: ['amenities'] });
    },
    onError: (e: any) => toast({ title: 'Could not create amenity', description: e?.response?.data?.message ?? e.message, variant: 'destructive' }),
  });

  const decide = useMutation({
    mutationFn: async ({ id, approve }: { id: string; approve: boolean }) =>
      (await api.put(`/bookings/${id}/${approve ? 'approve' : 'reject'}`)).data,
    onSuccess: (_d, vars) => {
      toast({ title: `Booking ${vars.approve ? 'approved' : 'rejected'}` });
      queryClient.invalidateQueries({ queryKey: ['pendingBookings'] });
    },
    onError: (e: any) => toast({ title: 'Action failed', description: e?.response?.data?.message ?? e.message, variant: 'destructive' }),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <CalendarCheck className="h-7 w-7" /> Bookings
      </h1>

      <Card>
        <CardHeader>
          <CardTitle>Pending Approvals</CardTitle>
          <CardDescription>Review and confirm resident booking requests.</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingPending ? (
            <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Amenity</TableHead>
                    <TableHead>Resident</TableHead>
                    <TableHead>Start</TableHead>
                    <TableHead>End</TableHead>
                    <TableHead className="text-right">Decision</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pending.length > 0 ? pending.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell className="font-medium">{amenities.find((a) => a.id === b.amenityId)?.name ?? b.amenityId}</TableCell>
                      <TableCell>{b.userId}</TableCell>
                      <TableCell>{fmt(b.startAt)}</TableCell>
                      <TableCell>{fmt(b.endAt)}</TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button size="sm" onClick={() => decide.mutate({ id: b.id, approve: true })} disabled={decide.isPending}>
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => decide.mutate({ id: b.id, approve: false })} disabled={decide.isPending}>
                          <X className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  )) : (
                    <TableRow><TableCell colSpan={5} className="h-24 text-center">No pending bookings.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add Amenity</CardTitle>
          <CardDescription>Define a bookable amenity for your society.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Community Hall" /></div>
            <div className="space-y-2"><Label>Category</Label><Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="HALL / GYM / POOL" /></div>
            <div className="space-y-2"><Label>Fee (₹)</Label><Input type="number" value={fee} onChange={(e) => setFee(e.target.value)} /></div>
            <div className="space-y-2"><Label>Max concurrent bookings</Label><Input type="number" value={maxConcurrent} onChange={(e) => setMaxConcurrent(e.target.value)} /></div>
            <div className="space-y-2"><Label>Advance booking (days)</Label><Input type="number" value={advanceDays} onChange={(e) => setAdvanceDays(e.target.value)} /></div>
            <label className="flex items-center gap-2 text-sm mt-7">
              <Checkbox checked={requiresApproval} onCheckedChange={(v) => setRequiresApproval(!!v)} /> Requires approval
            </label>
          </div>
          <Button disabled={!name || createAmenity.isPending} onClick={() => createAmenity.mutate()}>
            {createAmenity.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create Amenity
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Amenities</CardTitle></CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow><TableHead>Name</TableHead><TableHead>Category</TableHead><TableHead>Fee</TableHead><TableHead>Approval</TableHead><TableHead>Status</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {amenities.length > 0 ? amenities.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.name}</TableCell>
                    <TableCell>{a.category ?? '—'}</TableCell>
                    <TableCell>{Number(a.fee) > 0 ? `₹${Number(a.fee).toFixed(0)}` : '—'}</TableCell>
                    <TableCell>{a.requiresApproval ? 'Required' : 'Auto'}</TableCell>
                    <TableCell><Badge variant={a.active ? 'secondary' : 'outline'}>{a.active ? 'Active' : 'Inactive'}</Badge></TableCell>
                  </TableRow>
                )) : (
                  <TableRow><TableCell colSpan={5} className="h-24 text-center">No amenities yet.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
