import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { normalizePage, type Page } from '@/lib/api/page';
import { cleanParams } from '@/lib/api/resource';
import { keys } from '@/lib/query';
import type { Payment, PaymentOrder } from '@/types/api';

export interface PaymentSearch {
  userId?: string;
  receivedById?: string;
  billId?: string;
  /** yyyy-MM-ddTHH:mm:ss */
  startDate?: string;
  endDate?: string;
  paymentMode?: string;
  page: number;
  size: number;
}

export interface RecordPaymentBody {
  billId: string;
  amountPaid: number;
  /** yyyy-MM-ddTHH:mm:ss, not in the future */
  paymentDate: string;
  paymentMode: string;
  transactionId?: string;
  notes?: string;
}

export const paymentsApi = {
  /** Added in the migration: GET /api/payments (admin/staff, paginated, newest first). */
  search: async (p: PaymentSearch) => normalizePage((await api.get<Page<Payment>>('/payments', { params: cleanParams({ ...p }) })).data),
  mine: async () => (await api.get<Payment[]>('/payments/my-payments')).data,
  /** Payments recorded against one bill (any signed-in user; existed in v1 without a UI). */
  forBill: async (billId: string) => (await api.get<Payment[]>(`/payments/bill/${encodeURIComponent(billId)}`)).data,
  /** Admin/staff record an offline payment (cash, cheque, transfer). Existed in v1 without a UI. */
  record: async (body: RecordPaymentBody) => (await api.post<Payment>('/payments/record', body)).data,
  createOrder: async (billId: string) => (await api.post<PaymentOrder>('/payments/order', { billId })).data,
  verify: async (body: { billId: string; razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string }) =>
    (await api.post('/payments/verify', body)).data,
};

export const usePaymentSearch = (p: PaymentSearch) =>
  useQuery({ queryKey: keys.payments.search(p), queryFn: () => paymentsApi.search(p), placeholderData: (prev) => prev });

export const useMyPayments = () => useQuery({ queryKey: keys.payments.mine, queryFn: paymentsApi.mine });
export const useBillPayments = (billId?: string | null) =>
  useQuery({ queryKey: keys.payments.forBill(billId), queryFn: () => paymentsApi.forBill(billId!), enabled: !!billId });

/** Sum of recorded payments. */
export const totalPaid = (payments: Pick<Payment, 'amountPaid'>[] | undefined) =>
  (payments ?? []).reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0);

/** Modes staff can record at the office (online payments arrive through the gateway). */
export const OFFLINE_PAYMENT_MODES = ['Cash', 'Cheque', 'Bank Transfer', 'Other'] as const;

/** What the reference field means for each mode. */
export function referenceLabel(mode?: string | null) {
  switch (mode) {
    case 'Cheque':
      return 'Cheque number';
    case 'Bank Transfer':
      return 'UTR / transaction reference';
    case 'Cash':
      return 'Receipt number';
    default:
      return 'Reference';
  }
}

/** Modes offered in filters (unchanged from v1). */
export const PAYMENT_MODES = ['Cash', 'Cheque', 'Online Gateway', 'Bank Transfer', 'Other'] as const;

/** Loads Razorpay Checkout once. */
export function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}
