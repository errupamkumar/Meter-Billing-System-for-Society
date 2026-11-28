import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { keys, useAppMutation } from '@/lib/query';
import type { FeatureKey, FeatureMap, SocietyBranding } from '@/types/api';

export const societyApi = {
  features: async () => (await api.get<FeatureMap>('/society/features')).data,
  setFeature: async ({ key, enabled }: { key: FeatureKey; enabled: boolean }) =>
    (await api.put<FeatureMap>(`/society/features/${key}`, null, { params: { enabled } })).data,
  branding: async () => {
    const { data } = await api.get<SocietyBranding | ''>('/society/branding');
    return data || null; // the API returns an empty body when no branding is saved
  },
  saveBranding: async (b: SocietyBranding) => (await api.put<SocietyBranding>('/society/branding', b)).data,
};

/** Society module toggles. Until loaded, every feature counts as enabled so navigation never flashes empty. */
export function useFeatures(enabled = true) {
  return useQuery({ queryKey: keys.features, queryFn: societyApi.features, staleTime: 5 * 60_000, enabled });
}

export function useBranding() {
  return useQuery({ queryKey: keys.branding, queryFn: societyApi.branding });
}

export function useSetFeature() {
  return useAppMutation({
    mutationFn: societyApi.setFeature,
    success: (_d, v) => `${v.enabled ? 'Enabled' : 'Disabled'} for everyone in the society`,
    error: 'Could not update the module',
    invalidate: [keys.features],
  });
}

export function useSaveBranding() {
  return useAppMutation({
    mutationFn: societyApi.saveBranding,
    success: 'Branding saved',
    error: 'Could not save branding',
    invalidate: [keys.branding],
  });
}

export const FEATURE_LABELS: Record<FeatureKey, { label: string; description: string }> = {
  BILLING: { label: 'Billing and statements', description: 'Bills, bill generation and the resident account statement' },
  METER_READINGS: { label: 'Meter readings', description: 'Reading entry, review and resident usage history' },
  PAYMENTS: { label: 'Payments', description: 'Online payment for residents' },
  NOTIFICATIONS: { label: 'Notifications and broadcast', description: 'Targeted notices and society-wide broadcasts' },
  SUPPORT: { label: 'Support tickets', description: 'Residents raise issues, staff resolve them' },
  BOOKINGS: { label: 'Amenity bookings', description: 'Clubhouse, gym and other shared spaces' },
  SOCIAL: { label: 'Community channels', description: 'Announcements and neighbourhood discussion' },
  ACCOUNTING: { label: 'Finance and accounting', description: 'Invoices, expenses, books of account and financial reports' },
};
