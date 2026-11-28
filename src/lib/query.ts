'use client';

/**
 * React Query conventions: one QueryClient factory, hierarchical query keys, and a mutation hook
 * that handles the success toast, the error toast and cache invalidation consistently.
 */
import {
  QueryClient,
  useMutation,
  useQueryClient,
  type QueryKey,
  type UseMutationOptions,
} from '@tanstack/react-query';
import { getErrorMessage, getStatus } from '@/lib/api/errors';
import { notify } from '@/lib/notify';

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        refetchOnWindowFocus: false,
        retry: (count, error) => {
          const status = getStatus(error);
          if (status && status >= 400 && status < 500) return false; // auth/validation errors won't fix themselves
          return count < 2;
        },
      },
    },
  });
}

/** Central query-key registry: invalidate `keys.units.all` and every units query refreshes. */
export const keys = {
  session: ['session'] as const,
  features: ['society', 'features'] as const,
  branding: ['society', 'branding'] as const,
  settings: ['settings', 'global'] as const,
  societies: ['platform', 'societies'] as const,
  companies: { all: ['companies'] as const },
  complexes: { all: ['complexes'] as const, lookup: ['lookup', 'complexes'] as const },
  buildings: {
    all: ['buildings'] as const,
    lookup: ['lookup', 'buildings'] as const,
    inComplex: (complexId?: string) => ['lookup', 'complexes', complexId, 'buildings'] as const,
  },
  units: {
    all: ['units'] as const,
    lookup: ['lookup', 'units'] as const,
    inBuilding: (buildingId?: string) => ['lookup', 'buildings', buildingId, 'units'] as const,
  },
  users: { all: ['users'] as const },
  residents: { all: ['residents'] as const, detail: (id: string) => ['residents', id] as const },
  meters: {
    all: ['meters'] as const,
    latestReading: (id?: string) => ['meters', id, 'latest'] as const,
    forUnit: (unitId?: string) => ['meters', 'unit', unitId] as const,
    readings: (id?: string) => ['meters', id, 'readings'] as const,
  },
  readings: { search: (params: unknown) => ['readings', params] as const },
  billing: {
    configs: ['billing', 'configs'] as const,
    configsForComplex: (complexId?: string, date?: string) => ['billing', 'configs', complexId, date] as const,
    eligible: (params: unknown) => ['billing', 'eligible', params] as const,
    bill: (id?: string) => ['billing', 'bill', id] as const,
    myBills: ['billing', 'mine'] as const,
  },
  payments: {
    search: (params: unknown) => ['payments', params] as const,
    mine: ['payments', 'mine'] as const,
    forBill: (billId?: string | null) => ['payments', 'bill', billId] as const,
  },
  notificationPreferences: ['notifications', 'preferences'] as const,
  ledger: (params: unknown) => ['ledger', params] as const,
  dashboard: {
    admin: ['dashboard', 'admin'] as const,
    staff: ['dashboard', 'staff'] as const,
    resident: ['dashboard', 'resident'] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    page: (page: number, size: number) => ['notifications', 'page', page, size] as const,
    unread: ['notifications', 'unread'] as const,
  },
  tickets: {
    all: ['tickets'] as const,
    list: (params: unknown) => ['tickets', 'list', params] as const,
    mine: (page: number) => ['tickets', 'mine', page] as const,
    detail: (id?: string | null) => ['tickets', 'detail', id] as const,
  },
  amenities: ['amenities'] as const,
  bookings: { pending: ['bookings', 'pending'] as const, mine: ['bookings', 'mine'] as const },
  community: {
    channels: ['community', 'channels'] as const,
    posts: (channelId?: string) => ['community', 'posts', channelId] as const,
    comments: (postId: string) => ['community', 'comments', postId] as const,
  },
  integrations: { apiKeys: ['integrations', 'api-keys'] as const, salesforce: ['integrations', 'salesforce'] as const },
} as const;

interface AppMutationOptions<TData, TVars> extends Omit<UseMutationOptions<TData, unknown, TVars>, 'onError'> {
  /** Toast title on success; a function receives the result. Omit for silent success. */
  success?: string | ((data: TData, vars: TVars) => string | undefined);
  successDescription?: string | ((data: TData, vars: TVars) => string | undefined);
  /** Toast title on failure; the description comes from the server's error message. */
  error?: string;
  errorFallback?: string;
  /** Query keys to invalidate after success. */
  invalidate?: QueryKey[];
}

export function useAppMutation<TData = unknown, TVars = void>({
  success,
  successDescription,
  error,
  errorFallback,
  invalidate,
  onSuccess,
  ...options
}: AppMutationOptions<TData, TVars>) {
  const qc = useQueryClient();
  return useMutation<TData, unknown, TVars>({
    ...options,
    onSuccess: async (data, vars, ...rest) => {
      await Promise.all((invalidate ?? []).map((queryKey) => qc.invalidateQueries({ queryKey })));
      const title = typeof success === 'function' ? success(data, vars) : success;
      const desc = typeof successDescription === 'function' ? successDescription(data, vars) : successDescription;
      if (title) notify.success(title, desc);
      await onSuccess?.(data, vars, ...rest);
    },
    onError: (err) => {
      notify.error(error ?? 'Could not complete the action', getErrorMessage(err, errorFallback));
    },
  });
}
