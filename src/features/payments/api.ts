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

export const paymentsApi = {
  /** Added in the migration: GET /api/payments (admin/staff, paginated, newest first). */
  search: async (p: PaymentSearch) => normalizePage((await api.get<Page<Payment>>('/payments', { params: cleanParams({ ...p }) })).data),
  mine: async () => (await api.get<Payment[]>('/payments/my-payments')).data,
  createOrder: async (billId: string) => (await api.post<PaymentOrder>('/payments/order', { billId })).data,
  verify: async (body: { billId: string; razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string }) =>
    (await api.post('/payments/verify', body)).data,
};

export const usePaymentSearch = (p: PaymentSearch) =>
  useQuery({ queryKey: keys.payments.search(p), queryFn: () => paymentsApi.search(p), placeholderData: (prev) => prev });

export const useMyPayments = () => useQuery({ queryKey: keys.payments.mine, queryFn: paymentsApi.mine });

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
