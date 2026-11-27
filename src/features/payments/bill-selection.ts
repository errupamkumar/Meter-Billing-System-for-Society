import { parseDate } from '@/lib/format';
import type { Bill } from '@/types/api';

/** v1 rule: ?billId&amount picks that bill; otherwise the most recently due bill that is not paid, cancelled or draft. */
export function pickBillToPay(bills: Bill[], billId: string | null, amount: string | null = null): Bill | null {
  if (billId && amount) return bills.find((b) => b.id === billId) ?? null;
  const pending = bills.filter((b) => b.status !== 'PAID' && b.status !== 'CANCELLED' && b.status !== 'DRAFT');
  pending.sort((a, b) => {
    const due = (parseDate(b.dueDate)?.getTime() ?? 0) - (parseDate(a.dueDate)?.getTime() ?? 0);
    return due !== 0 ? due : (parseDate(b.billDate)?.getTime() ?? 0) - (parseDate(a.billDate)?.getTime() ?? 0);
  });
  return pending[0] ?? null;
}
