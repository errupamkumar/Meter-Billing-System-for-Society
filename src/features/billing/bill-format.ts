/**
 * Bill format helpers for the "Bill format and rules" screen: the same rules the backend applies
 * (BillNumberFormat, BillMath.interestLabel), used for the live preview. Pure functions, unit-tested.
 */
import type { Bill, BillingProfile, BillLineItem } from '@/types/api';

const TOKENS = ['PREFIX', 'FY', 'YYYY', 'MM', 'UNIT', 'SEQ'] as const;

/** "26-27" for a month in FY 2026-27 (or "2026" when the year starts in January). */
export function fyLabel(date: Date, fyStartMonth: number) {
  const month = date.getMonth() + 1;
  const start = month >= fyStartMonth ? date.getFullYear() : date.getFullYear() - 1;
  if (fyStartMonth === 1) return String(start);
  const two = (n: number) => String(n % 100).padStart(2, '0');
  return `${two(start)}-${two(start + 1)}`;
}

export function formatBillNumber(
  p: Pick<BillingProfile, 'billNumberFormat' | 'billNumberPrefix' | 'billNumberPadding' | 'fyStartMonth'>,
  opts: { date: Date; unit: string; seq: number },
) {
  const pattern = p.billNumberFormat?.trim() || '{SEQ}/{FY}';
  const padding = Math.max(1, Math.min(8, p.billNumberPadding || 1));
  return pattern
    .replaceAll('{PREFIX}', p.billNumberPrefix ?? '')
    .replaceAll('{FY}', fyLabel(opts.date, p.fyStartMonth || 4))
    .replaceAll('{YYYY}', String(opts.date.getFullYear()))
    .replaceAll('{MM}', String(opts.date.getMonth() + 1).padStart(2, '0'))
    .replaceAll('{UNIT}', opts.unit)
    .replaceAll('{SEQ}', String(opts.seq).padStart(padding, '0'));
}

/** Same checks as the server: returns a message, or null when the format is valid. */
export function validateBillNumberFormat(pattern: string | null | undefined): string | null {
  if (!pattern || !pattern.trim()) return 'Enter a bill number format.';
  if (!/^[A-Za-z0-9 /_.\-{}]{1,60}$/.test(pattern)) return 'Use letters, digits, / - _ . and the tokens only.';
  if (!pattern.includes('{SEQ}')) return 'The bill number format must contain {SEQ} so every bill gets a unique number.';
  const stripped = pattern.replace(new RegExp(`\\{(${TOKENS.join('|')})}`, 'g'), '');
  if (stripped.includes('{') || stripped.includes('}')) return 'Unknown token. Use {PREFIX}, {FY}, {YYYY}, {MM}, {UNIT} and {SEQ}.';
  return null;
}

/** "Interest@{RATE}%" → "Interest@21%". */
export function interestLabel(template: string | null | undefined, rate: number | null | undefined) {
  const r = Number(rate ?? 0);
  const plain = Number.isInteger(r) ? String(r) : String(Number(r.toFixed(4)));
  return (template?.trim() || 'Delayed payment charges').replaceAll('{RATE}', plain);
}

/** "For {SOCIETY}" → "For Shanti Kunj CHS Ltd". */
export function withSociety(text: string | null | undefined, society: string | null | undefined) {
  return (text ?? '').replaceAll('{SOCIETY}', society ?? 'the society');
}

/** Plain-language summary of when interest is charged, for the settings screen. */
export function interestSummary(p: Pick<BillingProfile, 'interestMethod' | 'interestRateAnnual' | 'interestFixedAmount' | 'interestGraceDays'>, lateFeePercent?: number) {
  const grace = p.interestGraceDays > 0 ? ` after ${p.interestGraceDays} days' grace` : '';
  switch (p.interestMethod) {
    case 'NONE':
      return 'No interest is charged on unpaid dues.';
    case 'FLAT_PERCENT':
      return `${lateFeePercent ?? 0}% of unpaid dues once per bill${grace} (the late fee under Tax and fees).`;
    case 'ANNUAL_RATE_MONTHLY':
      return `${p.interestRateAnnual}% a year on unpaid dues, charged monthly (${(p.interestRateAnnual / 12).toFixed(2)}% a month)${grace}.`;
    case 'ANNUAL_RATE_DAILY':
      return `${p.interestRateAnnual}% a year on unpaid dues, for the exact days overdue${grace}.`;
    case 'FIXED_AMOUNT':
      return `A fixed ₹${p.interestFixedAmount} on any bill left unpaid${grace}.`;
  }
}

function line(description: string, total: number, order: number): BillLineItem {
  return {
    id: `preview-${order}`,
    description,
    calculationBasis: 'FIXED_AMOUNT',
    taxable: false,
    taxableAmount: 0,
    nonTaxableAmount: total,
    total,
    displayOrder: order,
  };
}

/**
 * An example bill in the profile's format, for the live preview: a 370 sq ft tenanted unit with
 * ₹1,628 of last month's bill unpaid, the way a typical housing society bills.
 */
export function sampleBill(p: BillingProfile, society: { name: string; address?: string | null }, today = new Date()): Bill {
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const billDate = p.billDateRule === 'FIRST_OF_PERIOD' ? monthStart : today;
  const due =
    p.dueRule === 'DAY_OF_MONTH'
      ? (() => {
          const d = new Date(billDate.getFullYear(), billDate.getMonth(), Math.min(28, Math.max(1, p.dueDayOfMonth)));
          return d < billDate ? new Date(d.getFullYear(), d.getMonth() + 1, d.getDate()) : d;
        })()
      : new Date(billDate.getFullYear(), billDate.getMonth(), billDate.getDate() + 15);
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const outstanding = 1628;
  const interest =
    p.interestMethod === 'ANNUAL_RATE_MONTHLY'
      ? Math.round((outstanding * p.interestRateAnnual) / 100 / 12)
      : p.interestMethod === 'ANNUAL_RATE_DAILY'
        ? Math.round((outstanding * p.interestRateAnnual * 30) / 100 / 365)
        : p.interestMethod === 'FIXED_AMOUNT'
          ? p.interestFixedAmount
          : p.interestMethod === 'FLAT_PERCENT'
            ? Math.round(outstanding * 0.02)
            : 0;
  const lines = [line('Sinking Fund', 77, 10), line('Repair Fund', 231, 20), line('Service Charges', 1200, 30), line('Parking Charges', 0, 40), line('Non-Occupancy Charges', 120, 50)]
    .filter((l) => p.showZeroLines || Number(l.total) !== 0);
  const current = lines.reduce((s, l) => s + Number(l.total), 0);
  const total = current + interest + outstanding;
  return {
    id: 'preview',
    unitId: 'preview',
    billNumber: formatBillNumber(p, { date: monthStart, unit: 'A-101', seq: 139 }),
    billDate: iso(billDate),
    billMonth: monthStart.getMonth() + 1,
    billYear: monthStart.getFullYear(),
    dueDate: iso(due),
    billPeriodStart: iso(monthStart),
    billPeriodEnd: iso(new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0)),
    previousDues: outstanding,
    credits: 0,
    balanceCarriedForward: outstanding,
    delayedPaymentCharges: interest,
    currentCharges: current,
    amountDue: total,
    amountDueInWords: null,
    details: lines,
    taxableAmountTotal: 0,
    nonTaxableAmountTotal: current,
    cgstAmount: 0,
    sgstAmount: 0,
    totalGstAmount: 0,
    roundOff: 0,
    interestLabel: interestLabel(p.interestLabel, p.interestRateAnnual),
    status: 'GENERATED',
    unitDetails: { id: 'preview', number: 'A-101', areaSqFt: 370, residentName: 'R. Sharma' } as Bill['unitDetails'],
    complexDetails: { id: 'preview', name: society.name, address: society.address ?? '' } as Bill['complexDetails'],
  };
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function belowHundred(n: number) {
  return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
}

/** Whole number in words, Indian system (thousand, lakh, crore): 3284 → "Three Thousand Two Hundred Eighty-Four". */
export function numberInWords(value: number): string {
  let n = Math.floor(Math.abs(value));
  if (n === 0) return 'Zero';
  const parts: string[] = [];
  const crore = Math.floor(n / 10_000_000);
  n %= 10_000_000;
  const lakh = Math.floor(n / 100_000);
  n %= 100_000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  if (crore) parts.push(`${numberInWords(crore)} Crore`);
  if (lakh) parts.push(`${belowHundred(lakh)} Lakh`);
  if (thousand) parts.push(`${belowHundred(thousand)} Thousand`);
  if (hundred) parts.push(`${ONES[hundred]} Hundred`);
  if (rest) parts.push(belowHundred(rest));
  return parts.join(' ');
}

/** "Rupees Three Thousand Two Hundred Eighty-Four Only" (with paise when present), as the server prints it. */
export function rupeesInWords(amount: number | null | undefined) {
  const a = Math.round(Math.abs(Number(amount ?? 0)) * 100) / 100;
  const rupees = Math.floor(a);
  const paise = Math.round((a - rupees) * 100);
  const sign = Number(amount ?? 0) < 0 ? 'Minus ' : '';
  return `${sign}Rupees ${numberInWords(rupees)}${paise ? ` and ${numberInWords(paise)} Paise` : ''} Only`;
}
