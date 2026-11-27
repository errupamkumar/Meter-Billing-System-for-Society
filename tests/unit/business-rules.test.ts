/**
 * Business rules carried over from v1 unchanged. These tests pin their behaviour so a future
 * refactor cannot silently change who gets billed, what a resident pays, or how usage is computed.
 */
import { describe, expect, it } from 'vitest';
import { pickBillToPay } from '@/features/payments/bill-selection';
import { calculateUsage, usageSeries } from '@/features/readings/usage';
import { billingYears, previousMonth } from '@/features/billing/api';
import { BILL_STATUS, PAYABLE_BILL_STATUSES } from '@/components/shared/status';
import type { Bill, BillStatus, MeterReading } from '@/types/api';

const bill = (id: string, status: BillStatus, dueDate: string, billDate = '2026-01-01'): Bill =>
  ({ id, status, dueDate, billDate, billMonth: 1, billYear: 2026 }) as Bill;

describe('pickBillToPay (resident payment page)', () => {
  const bills = [
    bill('paid', 'PAID', '2026-12-30'),
    bill('older-due', 'GENERATED', '2026-10-10'),
    bill('newest-due', 'OVERDUE', '2026-11-10'),
    bill('draft', 'DRAFT', '2026-12-31'),
    bill('cancelled', 'CANCELLED', '2026-12-31'),
  ];
  it('uses the bill in the link when billId and amount are both given', () => {
    expect(pickBillToPay(bills, 'older-due', '100')?.id).toBe('older-due');
  });
  it('returns nothing for an unknown linked bill', () => {
    expect(pickBillToPay(bills, 'missing', '100')).toBeNull();
  });
  it('otherwise picks the most recently due bill that is not paid, cancelled or draft', () => {
    expect(pickBillToPay(bills, null)?.id).toBe('newest-due');
    expect(pickBillToPay(bills, 'older-due', null)?.id).toBe('newest-due'); // v1 needed both params
  });
  it('breaks due-date ties by bill date', () => {
    const tie = [bill('a', 'SENT', '2026-11-10', '2026-11-01'), bill('b', 'SENT', '2026-11-10', '2026-11-03')];
    expect(pickBillToPay(tie, null)?.id).toBe('b');
  });
  it('returns nothing when everything is settled', () => {
    expect(pickBillToPay([bill('p', 'PAID', '2026-01-01')], null)).toBeNull();
  });
});

describe('payable statuses and labels', () => {
  it('matches v1: generated, sent, overdue and partially paid bills can be paid', () => {
    expect([...PAYABLE_BILL_STATUSES].sort()).toEqual(['GENERATED', 'OVERDUE', 'PARTIALLY_PAID', 'SENT']);
  });
  it('shows generated and sent bills to residents as "Due"', () => {
    expect(BILL_STATUS.GENERATED.label).toBe('Due');
    expect(BILL_STATUS.SENT.label).toBe('Due');
  });
});

describe('calculateUsage (resident usage history)', () => {
  const r = (id: string, value: number, date: string, month?: number): MeterReading =>
    ({ id, meterId: 'M', readingValue: value, readingDate: date, readingYear: month ? 2026 : null, readingMonth: month ?? null }) as MeterReading;

  it('computes usage and days between consecutive readings, newest first', () => {
    const out = calculateUsage([r('aug', 4200, '2026-08-26T09:00:00', 8), r('oct', 4587, '2026-10-26T09:00:00', 10), r('sep', 4382, '2026-09-26T09:00:00', 9)]);
    expect(out.map((e) => e.id)).toEqual(['oct', 'sep', 'aug']);
    expect(out[0].usageSinceLast).toBe(205);
    expect(out[0].daysSinceLast).toBe(30);
    expect(out[1].usageSinceLast).toBe(182);
    expect(out[2].usageSinceLast).toBeUndefined(); // first reading has no predecessor
  });
  it('does not report negative usage for a lower (flagged) reading', () => {
    const out = calculateUsage([r('a', 500, '2026-09-01T00:00:00'), r('b', 450, '2026-10-01T00:00:00')]);
    expect(out[0].usageSinceLast).toBeUndefined();
  });
  it('accepts BigDecimal strings', () => {
    const out = calculateUsage([r('a', '100.5' as unknown as number, '2026-09-01T00:00:00'), r('b', '120.75' as unknown as number, '2026-10-01T00:00:00')]);
    expect(out[0].usageSinceLast).toBeCloseTo(20.25);
  });
  it('builds an oldest-first chart series labelled by billing period', () => {
    const series = usageSeries(calculateUsage([r('aug', 4200, '2026-08-26T09:00:00', 8), r('sep', 4382, '2026-09-26T09:00:00', 9), r('oct', 4587, '2026-10-26T09:00:00', 10)]));
    expect(series).toEqual([
      { period: "Sep '26", usage: 182 },
      { period: "Oct '26", usage: 205 },
    ]);
  });
});

describe('billing period defaults', () => {
  it('defaults to the previous month, across a year boundary', () => {
    expect(previousMonth(new Date(2026, 0, 15))).toEqual({ year: 2025, month: 12 });
    expect(previousMonth(new Date(2026, 10, 26))).toEqual({ year: 2026, month: 10 });
  });
  it('offers this year and the four before', () => {
    expect(billingYears(new Date(2026, 5, 1))).toEqual([2026, 2025, 2024, 2023, 2022]);
  });
});
