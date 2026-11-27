import { useQueries, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { keys, useAppMutation } from '@/lib/query';
import type { Amenity, AmenityBooking } from '@/types/api';
import { residentsApi } from '@/features/people/api';

export interface AmenityBody {
  name: string;
  category?: string;
  description?: string;
  fee: number;
  maxConcurrentBookings: number;
  advanceBookingDays: number;
  requiresApproval: boolean;
  active: boolean;
}

export const bookingsApi = {
  amenities: async () => (await api.get<Amenity[]>('/amenities')).data,
  createAmenity: async (body: AmenityBody) => (await api.post<Amenity>('/amenities', body)).data,
  pending: async () => (await api.get<AmenityBooking[]>('/bookings/pending')).data,
  mine: async () => (await api.get<AmenityBooking[]>('/bookings/my')).data,
  book: async (body: { amenityId: string; startAt: string; endAt: string; notes?: string }) => (await api.post<AmenityBooking>('/bookings', body)).data,
  decide: async ({ id, approve }: { id: string; approve: boolean }) => (await api.put<AmenityBooking>(`/bookings/${id}/${approve ? 'approve' : 'reject'}`)).data,
  cancel: async (id: string) => (await api.put<AmenityBooking>(`/bookings/${id}/cancel`)).data,
};

export const useAmenities = () => useQuery({ queryKey: keys.amenities, queryFn: bookingsApi.amenities });
export const usePendingBookings = () => useQuery({ queryKey: keys.bookings.pending, queryFn: bookingsApi.pending });
export const useMyBookings = () => useQuery({ queryKey: keys.bookings.mine, queryFn: bookingsApi.mine });

/** Resident names for booking rows (GET /residents/{id} is open to staff). */
export function useResidentNames(userIds: string[]) {
  const unique = [...new Set(userIds)];
  const results = useQueries({
    queries: unique.map((id) => ({ queryKey: ['residents', id], queryFn: () => residentsApi.get(id), staleTime: 5 * 60_000, retry: false })),
  });
  const names = new Map<string, string>();
  results.forEach((r, i) => r.data && names.set(unique[i], r.data.unitNumber ? `${r.data.name} · ${r.data.unitNumber}` : r.data.name));
  return names;
}

export function useBookingMutations() {
  return {
    createAmenity: useAppMutation({ mutationFn: bookingsApi.createAmenity, success: (a) => `${a.name} added`, error: 'Could not add the amenity', invalidate: [keys.amenities] }),
    decide: useAppMutation({
      mutationFn: bookingsApi.decide,
      success: (_b, v) => (v.approve ? 'Booking approved' : 'Booking rejected'),
      error: 'Could not update the booking',
      invalidate: [keys.bookings.pending, keys.bookings.mine],
    }),
    book: useAppMutation({
      mutationFn: bookingsApi.book,
      success: (b) => (b.status === 'APPROVED' ? 'Booking confirmed' : 'Booking requested'),
      successDescription: (b) => (b.status === 'PENDING' ? 'You will be notified once it is reviewed.' : undefined),
      error: 'Could not book',
      invalidate: [keys.bookings.mine],
    }),
    cancel: useAppMutation({ mutationFn: bookingsApi.cancel, success: 'Booking cancelled', error: 'Could not cancel', invalidate: [keys.bookings.mine, keys.bookings.pending] }),
  };
}
