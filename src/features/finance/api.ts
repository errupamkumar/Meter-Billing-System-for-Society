/**
 * Finance and accounting API (Spring: /api/finance/**). Types mirror the backend records in
 * finance/dto; amounts arrive as JSON numbers (BigDecimal) and are formatted with lib/format.
 */
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { cleanParams } from '@/lib/api/resource';
import { normalizePage, type Page } from '@/lib/api/page';
import { useAppMutation } from '@/lib/query';

export type Money = number;
export type Permission =
  | 'FINANCE_VIEW'
  | 'INVOICE_CREATE'
  | 'INVOICE_APPROVE'
  | 'PAYMENT_RECORD'
  | 'EXPENSE_CREATE'
  | 'EXPENSE_APPROVE'
  | 'PARTY_MANAGE'
  | 'JOURNAL_POST'
  | 'ACCOUNTS_MANAGE'
  | 'REPORTS_VIEW'
  | 'BILLING_CONFIGURE'
  | 'BILL_GENERATE'
  | 'SETTINGS_MANAGE';
export type FinanceModule = 'invoicing' | 'expenses' | 'accounting' | 'reports';
export type Modules = Record<FinanceModule, boolean>;
export type AccountGroupKey =
  | 'CAPITAL_ACCOUNT'
  | 'RESERVES_AND_SURPLUS'
  | 'LOANS_LIABILITY'
  | 'CURRENT_LIABILITIES'
  | 'SUNDRY_CREDITORS'
  | 'DUTIES_AND_TAXES'
  | 'FIXED_ASSETS'
  | 'INVESTMENTS'
  | 'CURRENT_ASSETS'
  | 'SUNDRY_DEBTORS'
  | 'BANK_ACCOUNTS'
  | 'CASH_IN_HAND'
  | 'DIRECT_INCOME'
  | 'INDIRECT_INCOME'
  | 'DIRECT_EXPENSES'
  | 'INDIRECT_EXPENSES';
export type Nature = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE';
export type VoucherType = 'JOURNAL' | 'SALES' | 'RECEIPT' | 'PURCHASE' | 'PAYMENT' | 'CONTRA';
export type Granularity = 'DAY' | 'MONTH' | 'YEAR';

export interface Organisation {
  societyName: string | null;
  address: string | null;
  state: string | null;
  stateCode: string | null;
  companyName: string | null;
  companyAddress: string | null;
  gstin: string | null;
  pan: string | null;
}
export interface Me {
  role: string;
  name: string;
  permissions: Permission[];
  modules: Modules;
  invoiceApprovalRequired: boolean;
  organisation: Organisation | null;
  /** Maintenance-billing permissions: work even while the accounting module is off. */
  billingPermissions?: Permission[];
  /** False when the society has switched the accounting module off. */
  accountingEnabled?: boolean;
}

export interface CardConfig {
  key: string;
  visible: boolean;
}
export interface CustomField {
  key: string;
  label: string;
  required: boolean;
}
export interface FinanceSettings {
  invoicePrefix: string;
  invoiceNumberFormat: string;
  numberPadding: number;
  resetNumberingYearly: boolean;
  invoiceTitle: string;
  invoiceTerms: string | null;
  invoiceFooter: string | null;
  invoiceTemplate: 'CLASSIC' | 'COMPACT';
  showTaxBreakdown: boolean;
  showBankDetails: boolean;
  bankDetails: string | null;
  defaultDueDays: number;
  defaultTaxRate: Money;
  invoiceApprovalRequired: boolean;
  expenseApprovalLimit: Money;
  fyStartMonth: number;
  syncMaintenance: boolean;
  modules: Modules;
  dashboard: { kpis: CardConfig[]; widgets: CardConfig[] };
  customFields: CustomField[];
  nextInvoiceNumber?: string;
}

export interface PermissionMatrix {
  permissions: { key: Permission; label: string }[];
  roles: string[];
  grants: Record<string, Record<Permission, boolean>>;
}

export interface Account {
  id: string;
  code: string;
  name: string;
  group: AccountGroupKey;
  groupLabel: string;
  nature: Nature;
  systemKey: string | null;
  system: boolean;
  active: boolean;
  openingBalance: Money;
  /** Signed, debit positive */
  balance: Money;
  description: string | null;
}
export interface GroupInfo {
  key: AccountGroupKey;
  label: string;
  nature: Nature;
}

export type PartyType = 'CUSTOMER' | 'VENDOR' | 'BOTH';
export interface Party {
  id: string;
  name: string;
  type: PartyType;
  gstin: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  userId: string | null;
  active: boolean;
  receivable: Money;
  payable: Money;
}

export interface Settlement {
  id: string;
  date: string;
  amount: Money;
  accountId: string;
  accountName: string;
  mode: string | null;
  reference: string | null;
  voucherId: string | null;
  createdBy: string | null;
}

export type InvoiceStatus = 'DRAFT' | 'ISSUED' | 'PARTIALLY_PAID' | 'PAID' | 'CANCELLED';
export interface InvoiceLine {
  id?: string;
  description: string;
  hsnSac: string | null;
  accountId: string;
  accountName?: string;
  quantity: Money;
  rate: Money;
  taxRate: Money;
  amount: Money;
  taxAmount: Money;
}
export interface Invoice {
  id: string;
  number: string;
  party: Party;
  date: string;
  dueDate: string;
  status: InvoiceStatus;
  interState: boolean;
  subtotal: Money;
  taxTotal: Money;
  cgst: Money;
  sgst: Money;
  igst: Money;
  roundOff: Money;
  total: Money;
  amountPaid: Money;
  balance: Money;
  notes: string | null;
  customFields: Record<string, string>;
  voucherId: string | null;
  createdBy: string | null;
  issuedBy: string | null;
  createdAt: string;
  overdue: boolean;
  lines: InvoiceLine[];
  receipts: Settlement[];
}
export interface InvoiceRequest {
  partyId: string;
  date: string;
  dueDate?: string | null;
  interState: boolean;
  notes?: string | null;
  customFields?: Record<string, string>;
  lines: { description: string; hsnSac?: string | null; accountId?: string | null; quantity: number; rate: number; taxRate: number }[];
  issue: boolean;
}

export type ExpenseStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'CANCELLED';
export interface Expense {
  id: string;
  number: string;
  date: string;
  dueDate: string | null;
  accountId: string;
  accountName: string;
  vendorId: string | null;
  vendorName: string | null;
  description: string;
  amount: Money;
  taxRate: Money;
  taxAmount: Money;
  total: Money;
  amountPaid: Money;
  balance: Money;
  status: ExpenseStatus;
  reference: string | null;
  notes: string | null;
  voucherId: string | null;
  createdBy: string | null;
  createdAt: string;
  overdue: boolean;
  payments: Settlement[];
}
export interface ExpenseRequest {
  date: string;
  accountId: string;
  vendorId?: string | null;
  description: string;
  amount: number;
  taxRate: number;
  paidFromAccountId?: string | null;
  dueDate?: string | null;
  reference?: string | null;
  notes?: string | null;
}
export interface SettleRequest {
  date: string;
  amount: number;
  accountId: string;
  mode?: string | null;
  reference?: string | null;
}

export interface VoucherLine {
  id: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  partyId: string | null;
  debit: Money;
  credit: Money;
  description: string | null;
}
export interface Voucher {
  id: string;
  type: VoucherType;
  number: string;
  date: string;
  narration: string | null;
  reference: string | null;
  source: string;
  sourceId: string | null;
  status: 'POSTED' | 'CANCELLED';
  amount: Money;
  createdBy: string | null;
  createdAt: string;
  cancelReason: string | null;
  lines: VoucherLine[];
}
export interface JournalRequest {
  type: VoucherType;
  date: string;
  narration?: string;
  reference?: string;
  lines: { accountId: string; debit?: number; credit?: number; partyId?: string | null; description?: string }[];
}

// ------------------------------------------------------------------ reports
export interface PeriodInfo {
  from: string;
  to: string;
  label: string;
}
export interface ReportRow {
  accountId: string | null;
  code: string | null;
  name: string;
  amount: Money;
  previous: Money | null;
}
export interface ReportSection {
  key: string;
  label: string;
  rows: ReportRow[];
  total: Money;
  previousTotal: Money | null;
}
export interface ProfitAndLoss {
  period: PeriodInfo;
  previousPeriod: PeriodInfo | null;
  sections: ReportSection[];
  grossProfit: Money;
  previousGrossProfit: Money | null;
  totalIncome: Money;
  previousTotalIncome: Money | null;
  totalExpenses: Money;
  previousTotalExpenses: Money | null;
  netProfit: Money;
  previousNetProfit: Money | null;
}
export interface BalanceSheet {
  asOf: string;
  previousAsOf: string | null;
  assets: ReportSection[];
  liabilities: ReportSection[];
  equity: ReportSection[];
  surplus: Money;
  previousSurplus: Money | null;
  openingDifference: Money;
  totalAssets: Money;
  previousTotalAssets: Money | null;
  totalLiabilitiesAndEquity: Money;
  previousTotalLiabilitiesAndEquity: Money | null;
  balanced: boolean;
}
export interface CashFlow {
  period: PeriodInfo;
  openingCash: Money;
  sections: { key: string; label: string; items: { label: string; inflow: Money; outflow: Money; net: Money }[]; net: Money }[];
  netChange: Money;
  closingCash: Money;
  closingByAccount: ReportRow[];
}
export interface TrialBalance {
  asOf: string;
  rows: { accountId: string; code: string; name: string; group: string; nature: Nature; debit: Money; credit: Money }[];
  totalDebit: Money;
  totalCredit: Money;
  balanced: boolean;
}
export interface Ledger {
  accountId: string;
  code: string;
  name: string;
  group: string;
  period: PeriodInfo;
  opening: Money;
  lines: { voucherId: string; voucherNumber: string; voucherType: VoucherType; date: string; narration: string | null; counterAccounts: string; debit: Money; credit: Money; balance: Money }[];
  totalDebit: Money;
  totalCredit: Money;
  closing: Money;
}
export interface Bucket {
  key: string;
  label: string;
  from: string;
  to: string;
  income: Money;
  expenses: Money;
  net: Money;
  cashIn: Money;
  cashOut: Money;
  salesVouchers: number;
}
export interface PeriodicSummary {
  period: PeriodInfo;
  granularity: Granularity;
  buckets: Bucket[];
  total: Bucket;
}
export interface AgingRow {
  partyId: string | null;
  partyName: string;
  notDue: Money;
  d1to30: Money;
  d31to60: Money;
  d61to90: Money;
  over90: Money;
  total: Money;
  documents: number;
}
export interface Aging {
  asOf: string;
  rows: AgingRow[];
  total: AgingRow;
  memberDues: Money | null;
}
export interface NamedAmount {
  id: string | null;
  name: string;
  amount: Money;
  previous: Money | null;
  count: number;
}
export interface ExpenseReport {
  period: PeriodInfo;
  previousPeriod: PeriodInfo | null;
  total: Money;
  previousTotal: Money | null;
  byCategory: NamedAmount[];
  byVendor: NamedAmount[];
  series: Bucket[];
  expenses: Expense[];
}
export interface InvoiceReport {
  period: PeriodInfo;
  previousPeriod: PeriodInfo | null;
  count: number;
  previousCount: number;
  invoiced: Money;
  previousInvoiced: Money | null;
  received: Money;
  outstanding: Money;
  byStatus: NamedAmount[];
  byCustomer: NamedAmount[];
  invoices: Invoice[];
}
export interface Kpi {
  key: string;
  label: string;
  value: Money;
  previous: Money | null;
  changePercent: number | null;
  format: 'money' | 'count';
  higherIsBetter: boolean;
}
export interface Dashboard {
  granularity: Granularity;
  period: PeriodInfo;
  previousPeriod: PeriodInfo;
  kpis: Kpi[];
  trend: { label: string; from: string; revenue: Money; expenses: Money; net: Money }[];
  expenseBreakdown: NamedAmount[];
  receivablesAging: AgingRow;
  recentVouchers: Voucher[];
  config: { kpis: CardConfig[]; widgets: CardConfig[] };
}
export interface SyncResult {
  billsPosted: number;
  billsReposted: number;
  billsCancelled: number;
  paymentsPosted: number;
}

// ------------------------------------------------------------------ client
const get = async <T,>(url: string, params?: Record<string, unknown>) => (await api.get<T>(url, { params: params ? cleanParams(params) : undefined })).data;

export const financeApi = {
  me: () => get<Me>('/finance/me'),
  settings: () => get<FinanceSettings>('/finance/settings'),
  saveSettings: async (s: FinanceSettings) => (await api.put<FinanceSettings>('/finance/settings', s)).data,
  permissions: () => get<PermissionMatrix>('/finance/permissions'),
  setPermission: async (b: { role: string; permission: Permission; granted: boolean }) => (await api.put<PermissionMatrix>('/finance/permissions', b)).data,
  resetPermissions: async () => (await api.post<PermissionMatrix>('/finance/permissions/reset')).data,
  sync: async () => (await api.post<SyncResult>('/finance/sync')).data,

  accounts: () => get<Account[]>('/finance/accounts'),
  groups: () => get<GroupInfo[]>('/finance/accounts/groups'),
  saveAccount: async ({ id, ...b }: { id?: string; code: string; name: string; group: AccountGroupKey; openingBalance: number; active: boolean; description?: string | null }) =>
    (id ? await api.put<Account>(`/finance/accounts/${id}`, b) : await api.post<Account>('/finance/accounts', b)).data,
  deleteAccount: async (id: string) => {
    await api.delete(`/finance/accounts/${id}`);
  },

  parties: () => get<Party[]>('/finance/parties'),
  saveParty: async ({ id, ...b }: Partial<Party> & { name: string; type: PartyType }) =>
    (id ? await api.put<Party>(`/finance/parties/${id}`, b) : await api.post<Party>('/finance/parties', b)).data,

  invoices: (p: { status?: string; from?: string; to?: string; partyId?: string }) => get<Invoice[]>('/finance/invoices', p),
  invoice: (id: string) => get<Invoice>(`/finance/invoices/${id}`),
  saveInvoice: async ({ id, body }: { id?: string; body: InvoiceRequest }) =>
    (id ? await api.put<Invoice>(`/finance/invoices/${id}`, body) : await api.post<Invoice>('/finance/invoices', body)).data,
  deleteInvoice: async (id: string) => {
    await api.delete(`/finance/invoices/${id}`);
  },
  issueInvoice: async (id: string) => (await api.post<Invoice>(`/finance/invoices/${id}/issue`)).data,
  receive: async ({ id, body }: { id: string; body: SettleRequest }) => (await api.post<Invoice>(`/finance/invoices/${id}/receipts`, body)).data,
  cancelInvoice: async ({ id, reason }: { id: string; reason: string }) => (await api.post<Invoice>(`/finance/invoices/${id}/cancel`, { reason })).data,

  expenses: (p: { status?: string; from?: string; to?: string; accountId?: string; vendorId?: string }) => get<Expense[]>('/finance/expenses', p),
  createExpense: async (b: ExpenseRequest) => (await api.post<Expense>('/finance/expenses', b)).data,
  payExpense: async ({ id, body }: { id: string; body: SettleRequest }) => (await api.post<Expense>(`/finance/expenses/${id}/payments`, body)).data,
  cancelExpense: async ({ id, reason }: { id: string; reason: string }) => (await api.post<Expense>(`/finance/expenses/${id}/cancel`, { reason })).data,

  vouchers: async (p: { from: string; to: string; type?: string; includeCancelled?: boolean; q?: string; page?: number; size?: number }) =>
    normalizePage((await api.get<Page<Voucher>>('/finance/vouchers', { params: cleanParams(p) })).data),
  voucher: (id: string) => get<Voucher>(`/finance/vouchers/${id}`),
  postVoucher: async (b: JournalRequest) => (await api.post<Voucher>('/finance/vouchers', b)).data,
  cancelVoucher: async ({ id, reason }: { id: string; reason: string }) => (await api.post<Voucher>(`/finance/vouchers/${id}/cancel`, { reason })).data,

  dashboard: (granularity: Granularity, date?: string) => get<Dashboard>('/finance/dashboard', { granularity, date }),
  trialBalance: (asOf: string) => get<TrialBalance>('/finance/reports/trial-balance', { asOf }),
  profitAndLoss: (from: string, to: string, compare: boolean) => get<ProfitAndLoss>('/finance/reports/profit-and-loss', { from, to, compare }),
  balanceSheet: (asOf: string, compare: boolean) => get<BalanceSheet>('/finance/reports/balance-sheet', { asOf, compare }),
  cashFlow: (from: string, to: string) => get<CashFlow>('/finance/reports/cash-flow', { from, to }),
  ledger: (accountId: string, from: string, to: string) => get<Ledger>('/finance/reports/ledger', { accountId, from, to }),
  periodic: (from: string, to: string, granularity: Granularity) => get<PeriodicSummary>('/finance/reports/periodic', { from, to, granularity }),
  receivables: () => get<Aging>('/finance/reports/receivables'),
  payables: () => get<Aging>('/finance/reports/payables'),
  expenseReport: (from: string, to: string, compare: boolean, granularity: Granularity) =>
    get<ExpenseReport>('/finance/reports/expenses', { from, to, compare, granularity }),
  invoiceReport: (from: string, to: string, compare: boolean) => get<InvoiceReport>('/finance/reports/invoices', { from, to, compare }),
};

// ------------------------------------------------------------------ query keys and hooks
export const fk = {
  all: ['finance'] as const,
  me: ['finance', 'me'] as const,
  settings: ['finance', 'settings'] as const,
  permissions: ['finance', 'permissions'] as const,
  accounts: ['finance', 'accounts'] as const,
  groups: ['finance', 'groups'] as const,
  parties: ['finance', 'parties'] as const,
  invoices: (p: unknown) => ['finance', 'invoices', p] as const,
  invoice: (id?: string) => ['finance', 'invoice', id] as const,
  expenses: (p: unknown) => ['finance', 'expenses', p] as const,
  vouchers: (p: unknown) => ['finance', 'vouchers', p] as const,
  report: (name: string, p: unknown) => ['finance', 'report', name, p] as const,
  dashboard: (g: Granularity, date?: string) => ['finance', 'dashboard', g, date] as const,
};

export const useFinanceMe = (enabled = true) => useQuery({ queryKey: fk.me, queryFn: financeApi.me, enabled, staleTime: 60_000 });
export const useFinanceSettings = () => useQuery({ queryKey: fk.settings, queryFn: financeApi.settings });
export const useAccounts = () => useQuery({ queryKey: fk.accounts, queryFn: financeApi.accounts });
export const useAccountGroups = () => useQuery({ queryKey: fk.groups, queryFn: financeApi.groups, staleTime: Infinity });
export const useParties = () => useQuery({ queryKey: fk.parties, queryFn: financeApi.parties });

/** Every finance write changes balances everywhere, so it refreshes the whole finance cache. */
export function useFinanceMutation<TData, TVars>(opts: {
  mutationFn: (v: TVars) => Promise<TData>;
  success?: string | ((d: TData, v: TVars) => string | undefined);
  successDescription?: string | ((d: TData, v: TVars) => string | undefined);
  error: string;
  onSuccess?: (d: TData, v: TVars) => void;
}) {
  return useAppMutation<TData, TVars>({
    mutationFn: opts.mutationFn,
    success: opts.success,
    successDescription: opts.successDescription,
    error: opts.error,
    invalidate: [fk.all],
    onSuccess: (d, v) => opts.onSuccess?.(d, v),
  });
}

/** Permission checks for the UI (the server enforces the same rules). */
export function useCan() {
  const me = useFinanceMe();
  const set = new Set(me.data?.permissions ?? []);
  const billingSet = new Set(me.data?.billingPermissions ?? []);
  const modules = me.data?.modules ?? { invoicing: true, expenses: true, accounting: true, reports: true };
  return {
    loading: me.isLoading,
    me: me.data,
    can: (p: Permission) => set.has(p),
    /** Maintenance billing (collections, receipts, charge heads, bill runs), independent of the accounting module. */
    billing: (p: Permission) => billingSet.has(p),
    module: (m: FinanceModule) => modules[m] !== false,
  };
}

export const VOUCHER_TYPES: { value: VoucherType; label: string; hint: string }[] = [
  { value: 'JOURNAL', label: 'Journal', hint: 'Adjustments, provisions, transfers between non-cash accounts' },
  { value: 'RECEIPT', label: 'Receipt', hint: 'Money received into cash or bank' },
  { value: 'PAYMENT', label: 'Payment', hint: 'Money paid out of cash or bank' },
  { value: 'CONTRA', label: 'Contra', hint: 'Cash deposited to or withdrawn from the bank' },
  { value: 'SALES', label: 'Sales', hint: 'Income earned (invoices create these for you)' },
  { value: 'PURCHASE', label: 'Purchase', hint: 'Bills from vendors (expenses create these for you)' },
];

export const voucherTypeLabel = (t: VoucherType) => VOUCHER_TYPES.find((v) => v.value === t)?.label ?? t;

export const SETTLEMENT_MODES = ['Cash', 'UPI', 'Cheque', 'Bank transfer', 'Card', 'Other'] as const;

export const ROLE_LABELS: Record<string, string> = {
  ACCOUNTANT: 'Accountant',
  BILLING_USER: 'Billing user',
  VIEWER: 'Viewer',
  STAFF: 'Staff',
  ADMIN: 'Admin',
  SOCIETY_ADMIN: 'Society admin',
  SUPER_ADMIN: 'Platform admin',
};

export const isCashOrBank = (a: Account) => a.group === 'CASH_IN_HAND' || a.group === 'BANK_ACCOUNTS';
export const isIncome = (a: Account) => a.nature === 'INCOME';
export const isExpenseTarget = (a: Account) => a.nature === 'EXPENSE' || a.group === 'FIXED_ASSETS' || a.group === 'CURRENT_ASSETS';

export type { Page };
