import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { getStatus } from '@/lib/api/errors';
import { normalizePage, type Page } from '@/lib/api/page';
import { cleanParams } from '@/lib/api/resource';
import { keys, useAppMutation } from '@/lib/query';
import type { MeterReading } from '@/types/api';
import { metersApi } from '@/features/meters/api';

export interface ReadingSearch {
  meterId?: string;
  startDate?: string;
  endDate?: string;
  flagged?: boolean;
  page: number;
  size: number;
}

export const readingsApi = {
  search: async (p: ReadingSearch) =>
    normalizePage((await api.get<Page<MeterReading>>('/meter-readings/search', { params: cleanParams({ ...p }) })).data),
};

export const useReadingSearch = (p: ReadingSearch) =>
  useQuery({ queryKey: keys.readings.search(p), queryFn: () => readingsApi.search(p), placeholderData: (prev) => prev });

/**
 * A resident's reading history, read from their unit meter. v1 used /meter-readings/my-history,
 * which returns readings the caller *entered* (always none for a resident); see QA report D-03.
 */
export function useUnitReadings(unitId?: string | null) {
  const meter = useQuery({
    queryKey: keys.meters.forUnit(unitId ?? undefined),
    queryFn: async () => {
      try {
        return await metersApi.forUnit(unitId!);
      } catch (e) {
        if (getStatus(e) === 404) return null;
        throw e;
      }
    },
    enabled: !!unitId,
  });
  const readings = useQuery({
    queryKey: keys.meters.readings(meter.data?.id),
    queryFn: () => metersApi.readings(meter.data!.id, 36),
    enabled: !!meter.data?.id,
  });
  return {
    meter: meter.data,
    readings: readings.data?.content,
    isLoading: meter.isLoading || (!!meter.data && readings.isLoading),
    error: meter.error ?? readings.error,
    refetch: () => void (meter.refetch(), readings.refetch()),
  };
}

export function useAddReading(onDone?: () => void) {
  return useAppMutation({
    mutationFn: metersApi.addReading,
    success: (r) => `Reading saved for ${r.meterLocationDescription ?? r.meterId}`,
    successDescription: (r) => (r.flagged ? 'It is lower than the previous reading, so it is flagged for review.' : undefined),
    error: 'Could not save the reading',
    invalidate: [keys.meters.all, ['readings'], keys.dashboard.staff, keys.dashboard.admin],
    onSuccess: () => onDone?.(),
  });
}
