'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { FeatureMap } from '@/types/modules';

/**
 * Fetches the current society's enabled modules. Used to show/hide navigation and gate UI.
 * Defaults every feature to enabled until loaded so the app is never blank on first paint.
 */
export function useFeatures() {
  return useQuery<FeatureMap>({
    queryKey: ['societyFeatures'],
    queryFn: async () => {
      const { data } = await api.get<FeatureMap>('/society/features');
      return data;
    },
    staleTime: 1000 * 60 * 5,
  });
}
