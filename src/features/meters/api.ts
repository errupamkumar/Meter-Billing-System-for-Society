import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { normalizePage, type Page } from '@/lib/api/page';
import { getStatus } from '@/lib/api/errors';
import { keys, useAppMutation } from '@/lib/query';
import type { Meter, MeterReading, MeterType, UtilityType } from '@/types/api';

export interface MeterBody {
  type: MeterType;
  utilityType?: UtilityType;
  locationDescription: string;
  unitId?: string;
  buildingId?: string;
  complexId?: string;
}

export interface ReadingBody {
  readingValue: number;
  /** yyyy-MM-ddTHH:mm:ss; the backend derives the billing month/year from it */
  readingDate: string;
  notes?: string | null;
}

export const metersApi = {
  list: async (type?: MeterType) => (await api.get<Meter[]>('/meters', { params: type ? { type } : undefined })).data,
  create: async (body: MeterBody & { id: string }) => (await api.post<Meter>('/meters', body)).data,
  update: async ({ id, body }: { id: string; body: MeterBody }) => (await api.put<Meter>(`/meters/${encodeURIComponent(id)}`, body)).data,
  remove: async (id: string) => {
    await api.delete(`/meters/${encodeURIComponent(id)}`);
  },
  forUnit: async (unitId: string) => (await api.get<Meter>(`/meters/unit/${unitId}`)).data,
  latestReading: async (id: string): Promise<MeterReading | null> => {
    try {
      return (await api.get<MeterReading>(`/meters/${encodeURIComponent(id)}/readings/latest`)).data;
    } catch (e) {
      if (getStatus(e) === 404) return null; // no reading yet is a normal state
      throw e;
    }
  },
  readings: async (id: string, size = 24) =>
    normalizePage((await api.get<Page<MeterReading>>(`/meters/${encodeURIComponent(id)}/readings`, { params: { page: 0, size } })).data),
  addReading: async ({ meterId, body }: { meterId: string; body: ReadingBody }) =>
    (await api.post<MeterReading>(`/meters/${encodeURIComponent(meterId)}/readings`, body)).data,
};

export const useMeters = () => useQuery({ queryKey: keys.meters.all, queryFn: () => metersApi.list() });
export const useLatestReading = (meterId?: string) =>
  useQuery({ queryKey: keys.meters.latestReading(meterId), queryFn: () => metersApi.latestReading(meterId!), enabled: !!meterId });

export function useMeterMutations(onSaved?: () => void) {
  const invalidate = [keys.meters.all];
  return {
    create: useAppMutation({ mutationFn: metersApi.create, success: 'Meter added', error: 'Could not add the meter', invalidate, onSuccess: () => onSaved?.() }),
    update: useAppMutation({ mutationFn: metersApi.update, success: 'Meter updated', error: 'Could not update the meter', invalidate, onSuccess: () => onSaved?.() }),
    remove: useAppMutation({ mutationFn: metersApi.remove, success: 'Meter deleted', error: 'Could not delete the meter', invalidate }),
  };
}

export const METER_TYPES: { value: MeterType; label: string }[] = [
  { value: 'UNIT', label: 'Unit meter' },
  { value: 'BUILDING_COMMON', label: 'Building common area' },
  { value: 'COMPLEX_COMMON', label: 'Complex common area' },
];

export const UTILITY_TYPES: { value: UtilityType; label: string }[] = [
  { value: 'ELECTRICITY', label: 'Electricity' },
  { value: 'WATER', label: 'Water' },
  { value: 'GAS', label: 'Gas' },
  { value: 'BTU', label: 'BTU (heating/cooling)' },
  { value: 'OTHER', label: 'Other' },
];

export const meterTypeLabel = (t?: MeterType | null) => METER_TYPES.find((m) => m.value === t)?.label ?? '—';

/** Who a meter serves, in words: "Unit A-101", "Tower A", "Ashiana Greens". */
export function meterOwnerLabel(m: Meter) {
  if (m.type === 'UNIT') return m.unitNumber ? `Unit ${m.unitNumber}` : m.ownerId;
  if (m.type === 'BUILDING_COMMON') return m.buildingName ?? m.ownerId;
  return m.complexName ?? m.ownerId;
}
