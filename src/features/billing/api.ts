import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { cleanParams } from '@/lib/api/resource';
import { keys, useAppMutation } from '@/lib/query';
import type {
  Bill,
  BillItemConfig,
  BillItemConfigInput,
  CalculationBasis,
  GlobalSettings,
  MonthlyBillGenerationRequest,
  MonthlyBillGenerationResponse,
  UnitBillingStatus,
} from '@/types/api';

export interface EligibleParams {
  year: number;
  month: number;
  complexId?: string;
  buildingId?: string;
  unitId?: string;
}

export const billingApi = {
  configs: async () => (await api.get<BillItemConfig[]>('/billing-config')).data,
  configsForComplex: async (complexId: string, billingDate: string) =>
    (await api.get<BillItemConfig[]>(`/billing-config/complex/${complexId}`, { params: { billingDate } })).data,
  createConfig: async (body: BillItemConfigInput) => (await api.post<BillItemConfig>('/billing-config', body)).data,
  updateConfig: async (body: BillItemConfig) => (await api.put<BillItemConfig>(`/billing-config/${body.id}`, body)).data,
  deleteConfig: async (id: string) => {
    await api.delete(`/billing-config/${id}`);
  },
  eligibleUnits: async (p: EligibleParams) => (await api.get<UnitBillingStatus[]>('/billing/eligible-units', { params: cleanParams({ ...p }) })).data,
  generate: async (p: { unitId: string; year: number; month: number }) => (await api.post<Bill>('/billing/generate', null, { params: p })).data,
  bill: async (id: string) => (await api.get<Bill>(`/billing/${id}`)).data,
  billsForUnit: async (unitId: string) => (await api.get<Bill[]>(`/billing/unit/${unitId}`)).data,
  myBills: async () => (await api.get<Bill[]>('/billing/my-bills')).data,
  monthlyRun: async (body: MonthlyBillGenerationRequest) =>
    (await api.post<MonthlyBillGenerationResponse>('/monthly-billing/generate-for-complex', body)).data,
  settings: async () => (await api.get<GlobalSettings>('/settings/global')).data,
  saveSettings: async (body: GlobalSettings) => (await api.put<GlobalSettings>('/settings/global', body)).data,
};

/** Link to the resident payment page for a bill (same query contract as v1). */
export const payHref = (b: Pick<Bill, 'id' | 'amountDue'>) => `/user/payment?billId=${b.id}&amount=${Number(b.amountDue ?? 0)}`;

export const useBillItemConfigs = () => useQuery({ queryKey: keys.billing.configs, queryFn: billingApi.configs });
export const useConfigsForComplex = (complexId?: string, billingDate?: string) =>
  useQuery({
    queryKey: keys.billing.configsForComplex(complexId, billingDate),
    queryFn: () => billingApi.configsForComplex(complexId!, billingDate!),
    enabled: !!complexId && !!billingDate,
  });
export const useBill = (id?: string | null) => useQuery({ queryKey: keys.billing.bill(id ?? undefined), queryFn: () => billingApi.bill(id!), enabled: !!id });
export const useMyBills = () => useQuery({ queryKey: keys.billing.myBills, queryFn: billingApi.myBills });
export const useUnitBills = (unitId?: string) =>
  useQuery({ queryKey: ['billing', 'unit', unitId], queryFn: () => billingApi.billsForUnit(unitId!), enabled: !!unitId });
export const useGlobalSettings = () => useQuery({ queryKey: keys.settings, queryFn: billingApi.settings });

/** Backend reports configs referenced by bills with 409 (or a 500 carrying this text): same handling as v1. */
export function configDeleteMessage(err: unknown, fallback: string) {
  const e = err as { response?: { status?: number; data?: { message?: string } } };
  if (e?.response?.status === 409 || e?.response?.data?.message?.includes('currently used in existing bills')) {
    return 'Cannot delete: this bill item is used in existing bills.';
  }
  return fallback;
}

export function useBillItemMutations(onSaved?: () => void) {
  const invalidate = [keys.billing.configs, ['billing', 'configs']];
  return {
    create: useAppMutation({ mutationFn: billingApi.createConfig, success: 'Bill item added', error: 'Could not add the bill item', invalidate, onSuccess: () => onSaved?.() }),
    update: useAppMutation({ mutationFn: billingApi.updateConfig, success: 'Bill item updated', error: 'Could not update the bill item', invalidate, onSuccess: () => onSaved?.() }),
  };
}

export function useSaveSettings() {
  return useAppMutation({
    mutationFn: billingApi.saveSettings,
    success: 'Billing settings saved',
    successDescription: 'They apply to bills generated from now on.',
    error: 'Could not save settings',
    invalidate: [keys.settings],
  });
}

// ---------------------------------------------------------------- option lists (unchanged from v1)
export const CALCULATION_BASES: { value: CalculationBasis; label: string; hint: string }[] = [
  { value: 'AREA', label: 'Area', hint: 'Rate × unit area in sq.ft.' },
  { value: 'FIXED_AMOUNT', label: 'Fixed amount', hint: 'Same amount for every unit' },
  { value: 'USAGE', label: 'Usage', hint: 'Rate × metered consumption' },
  { value: 'COMPLEX_WEIGHTED_CAPACITY', label: 'Weighted capacity', hint: 'Share of common usage by building meter capacity' },
  { value: 'OTHER', label: 'Other', hint: '' },
];
export const RATE_UNITS = ['sq.ft.', 'fixed', 'kWh', 'Month', 'Year', 'Unit', 'Other'] as const;
export const BUILDING_TYPES = ['Flats', 'Bungalow', 'Duplex', 'Villa', 'Commercial', 'Other'] as const;

export const basisLabel = (b?: string | null) => CALCULATION_BASES.find((x) => x.value === b)?.label ?? b ?? '—';

/** Years offered in billing period pickers: this year and the four before (as in v1). */
export function billingYears(now = new Date()) {
  return Array.from({ length: 5 }, (_, i) => now.getFullYear() - i);
}

/** Default billing period: the previous calendar month (as in v1). */
export function previousMonth(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}
