/**
 * Collections maths for one billing period: who has paid, what is outstanding, collection rate.
 * Pure functions over data the API already returns (bill status, amount due, recorded payments);
 * the bill status itself is always the server's.
 */
import type { UnitBillStatus } from '@/types/api';

export type CollectionBucket = 'PAID' | 'PARTIALLY_PAID' | 'DUE' | 'OVERDUE' | 'NOT_GENERATED' | 'OTHER';

export function bucketOf(status?: UnitBillStatus | null): CollectionBucket {
  switch (status) {
    case 'PAID':
      return 'PAID';
    case 'PARTIALLY_PAID':
      return 'PARTIALLY_PAID';
    case 'GENERATED':
    case 'SENT':
      return 'DUE';
    case 'OVERDUE':
      return 'OVERDUE';
    case 'NOT_GENERATED':
    case null:
    case undefined:
      return 'NOT_GENERATED';
    default:
      return 'OTHER'; // DRAFT, CANCELLED: not counted as billed
  }
}

export const isUnpaid = (b: CollectionBucket) => b === 'DUE' || b === 'OVERDUE' || b === 'PARTIALLY_PAID';

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Outstanding on a bill: nothing when paid, the remainder when part-paid, the full amount otherwise. */
export function outstandingFor(bucket: CollectionBucket, amountDue: number | null, paid = 0): number | null {
  if (amountDue === null) return null;
  if (bucket === 'PAID' || bucket === 'OTHER' || bucket === 'NOT_GENERATED') return 0;
  return Math.max(round2(amountDue - paid), 0);
}

export interface CollectionRow {
  unitId: string;
  unitNumber: string;
  residentName?: string | null;
  buildingName?: string | null;
  status: UnitBillStatus;
  bucket: CollectionBucket;
  billId?: string | null;
  billNumber?: string | null;
  dueDate?: string | null;
  /** Amount due on the bill (includes carried-forward dues), null while loading */
  billed: number | null;
  outstanding: number | null;
  /** Owner's account, used for payment reminders (bills are posted to the owner, QA D-01) */
  ownerUserId?: string | null;
  ownerName?: string | null;
}

export interface CollectionSummary {
  units: number;
  billedUnits: number;
  billed: number;
  outstanding: number;
  collected: number;
  /** collected / billed, 0..1; null when nothing is billed */
  rate: number | null;
  unpaidUnits: number;
  counts: Record<CollectionBucket, number>;
}

export function summarize(rows: CollectionRow[]): CollectionSummary {
  const counts: Record<CollectionBucket, number> = { PAID: 0, PARTIALLY_PAID: 0, DUE: 0, OVERDUE: 0, NOT_GENERATED: 0, OTHER: 0 };
  let billed = 0;
  let outstanding = 0;
  let billedUnits = 0;
  for (const r of rows) {
    counts[r.bucket] += 1;
    if (r.bucket === 'NOT_GENERATED' || r.bucket === 'OTHER') continue;
    billedUnits += 1;
    billed += r.billed ?? 0;
    outstanding += r.outstanding ?? 0;
  }
  billed = round2(billed);
  outstanding = round2(outstanding);
  const collected = round2(billed - outstanding);
  return {
    units: rows.length,
    billedUnits,
    billed,
    outstanding,
    collected,
    rate: billed > 0 ? collected / billed : null,
    unpaidUnits: counts.DUE + counts.OVERDUE + counts.PARTIALLY_PAID,
    counts,
  };
}

export type CollectionFilter = 'all' | 'unpaid' | 'paid' | 'not-generated';

export function matchesFilter(row: CollectionRow, filter: CollectionFilter) {
  if (filter === 'unpaid') return isUnpaid(row.bucket);
  if (filter === 'paid') return row.bucket === 'PAID';
  if (filter === 'not-generated') return row.bucket === 'NOT_GENERATED';
  return true;
}

/** Unpaid first (overdue, then part-paid, then due), then by unit number. */
export function sortForFollowUp(rows: CollectionRow[]): CollectionRow[] {
  const order: Record<CollectionBucket, number> = { OVERDUE: 0, PARTIALLY_PAID: 1, DUE: 2, NOT_GENERATED: 3, PAID: 4, OTHER: 5 };
  return [...rows].sort((a, b) => order[a.bucket] - order[b.bucket] || a.unitNumber.localeCompare(b.unitNumber, undefined, { numeric: true }));
}

/** Reminder text sent as an in-app notification (and the resident's enabled channels). */
export function reminderMessage(r: Pick<CollectionRow, 'billNumber' | 'outstanding' | 'dueDate' | 'bucket'>, period: string, fmt: { money: (n: number) => string; date: (d?: string | null) => string }) {
  const amount = fmt.money(r.outstanding ?? 0);
  const due = r.dueDate ? (r.bucket === 'OVERDUE' ? ` was due on ${fmt.date(r.dueDate)}` : ` is due on ${fmt.date(r.dueDate)}`) : ' is due';
  return {
    title: `Payment reminder: ${period} maintenance`,
    message: `${amount} on bill ${r.billNumber ?? ''}${due}. Pay online from the resident portal, or at the society office by cash or cheque.`.replace('bill  ', 'bill '),
  };
}
