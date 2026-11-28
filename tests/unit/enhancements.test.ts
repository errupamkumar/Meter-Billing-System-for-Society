/**
 * UX enhancements from the market review (docs/MARKET-RESEARCH.md): collections maths, reading-round
 * checks, command palette search, mobile tabs and CSV export.
 */
import { describe, expect, it } from 'vitest';
import {
  bucketOf,
  matchesFilter,
  outstandingFor,
  reminderMessage,
  sortForFollowUp,
  summarize,
  type CollectionRow,
} from '@/features/collections/collections';
import { checkReading, isReadInPeriod, routeOrder } from '@/features/readings/round';
import { filterCommands, scoreCommand, type CommandItem } from '@/lib/commands';
import { mobileTabItems, PORTALS, visibleGroups } from '@/config/navigation';
import { csvFileName, toCsv } from '@/lib/csv';
import { referenceLabel, totalPaid } from '@/features/payments/api';
import { receiptNumber } from '@/features/payments/receipt';
import type { Meter, UnitBillStatus } from '@/types/api';

const row = (unitNumber: string, status: UnitBillStatus, billed: number | null, outstanding: number | null): CollectionRow => ({
  unitId: unitNumber,
  unitNumber,
  status,
  bucket: bucketOf(status),
  billed,
  outstanding,
});

describe('collections', () => {
  it('maps server bill statuses to follow-up buckets (GENERATED and SENT read as Due)', () => {
    expect(bucketOf('GENERATED')).toBe('DUE');
    expect(bucketOf('SENT')).toBe('DUE');
    expect(bucketOf('OVERDUE')).toBe('OVERDUE');
    expect(bucketOf('PARTIALLY_PAID')).toBe('PARTIALLY_PAID');
    expect(bucketOf('PAID')).toBe('PAID');
    expect(bucketOf(undefined)).toBe('NOT_GENERATED');
    expect(bucketOf('CANCELLED')).toBe('OTHER');
  });

  it('computes outstanding from the bill and recorded payments, never negative', () => {
    expect(outstandingFor('PAID', 6355)).toBe(0);
    expect(outstandingFor('DUE', 6355)).toBe(6355);
    expect(outstandingFor('PARTIALLY_PAID', 6355, 3000)).toBe(3355);
    expect(outstandingFor('PARTIALLY_PAID', 100, 150)).toBe(0);
    expect(outstandingFor('DUE', null)).toBeNull();
  });

  it('summarises billed, collected, outstanding and the collection rate', () => {
    const s = summarize([
      row('A-101', 'PAID', 6355, 0),
      row('A-102', 'PARTIALLY_PAID', 6500, 3500),
      row('A-201', 'OVERDUE', 6000, 6000),
      row('B-102', 'NOT_GENERATED', 0, 0),
    ]);
    expect(s.billed).toBe(18855);
    expect(s.outstanding).toBe(9500);
    expect(s.collected).toBe(9355);
    expect(s.rate).toBeCloseTo(9355 / 18855, 6);
    expect(s.unpaidUnits).toBe(2);
    expect(s.billedUnits).toBe(3);
    expect(s.counts.NOT_GENERATED).toBe(1);
  });

  it('has no rate when nothing is billed', () => {
    expect(summarize([row('B-102', 'NOT_GENERATED', 0, 0)]).rate).toBeNull();
  });

  it('filters and orders units for follow-up: overdue, part-paid, due, then the rest', () => {
    const rows = [row('A-2', 'PAID', 1, 0), row('A-10', 'GENERATED', 1, 1), row('A-3', 'OVERDUE', 1, 1), row('A-1', 'PARTIALLY_PAID', 2, 1)];
    expect(sortForFollowUp(rows).map((r) => r.unitNumber)).toEqual(['A-3', 'A-1', 'A-10', 'A-2']);
    expect(rows.filter((r) => matchesFilter(r, 'unpaid')).map((r) => r.unitNumber)).toEqual(['A-10', 'A-3', 'A-1']);
    expect(rows.filter((r) => matchesFilter(r, 'paid'))).toHaveLength(1);
  });

  it('writes a plain reminder with the amount and due date', () => {
    const fmt = { money: (n: number) => `₹${n}`, date: (d?: string | null) => d ?? '' };
    const r = reminderMessage({ billNumber: 'ARG/26-27/A-101-0001', outstanding: 6355, dueDate: '2026-12-12', bucket: 'OVERDUE' }, 'October 2026', fmt);
    expect(r.title).toBe('Payment reminder: October 2026 maintenance');
    expect(r.message).toContain('₹6355 on bill ARG/26-27/A-101-0001 was due on 2026-12-12.');
    expect(r.message).not.toMatch(/!/);
  });
});

describe('payments helpers', () => {
  it('totals recorded payments and labels the reference by mode', () => {
    expect(totalPaid([{ amountPaid: '1000.50' }, { amountPaid: 499.5 }])).toBe(1500);
    expect(totalPaid(undefined)).toBe(0);
    expect(referenceLabel('Cheque')).toBe('Cheque number');
    expect(referenceLabel('Bank Transfer')).toBe('UTR / transaction reference');
  });

  it('derives a stable receipt number from the payment id', () => {
    expect(receiptNumber({ id: '3f2a9c1e-77aa-4b1c-9d10-aa11bb22cc33' })).toBe('RCPT-3F2A9C1E77');
  });
});

describe('reading round', () => {
  it('applies the v1 reading rule and flags lower readings for confirmation', () => {
    expect(checkReading('', 100)).toEqual({ kind: 'empty' });
    expect(checkReading('12.345', 100).kind).toBe('invalid');
    expect(checkReading('-5', 100).kind).toBe('invalid');
    expect(checkReading('150.25', 100)).toEqual({ kind: 'ok', value: 150.25, usage: 50.25 });
    expect(checkReading('90', 100)).toEqual({ kind: 'lower', value: 90, last: 100 });
    expect(checkReading('5', null)).toEqual({ kind: 'ok', value: 5, usage: null });
  });

  it('knows whether a meter is already read this month', () => {
    expect(isReadInPeriod({ lastReadingYear: 2026, lastReadingMonth: 11 }, 2026, 11)).toBe(true);
    expect(isReadInPeriod({ lastReadingYear: 2026, lastReadingMonth: 10 }, 2026, 11)).toBe(false);
    expect(isReadInPeriod({ lastReadingDate: '2026-11-03T09:15:00' }, 2026, 11)).toBe(true);
    expect(isReadInPeriod({}, 2026, 11)).toBe(false);
  });

  it('orders the route by building, unit meters first, unit numbers numerically', () => {
    const m = (id: string, buildingName: string, unitNumber: string | null, type: Meter['type'] = 'UNIT') =>
      ({ id, buildingName, unitNumber, type, locationDescription: id, ownerId: id }) as Meter;
    const sorted = [m('c', 'Tower B', 'B-101'), m('x', 'Tower A', null, 'BUILDING_COMMON'), m('b', 'Tower A', 'A-10'), m('a', 'Tower A', 'A-2')].sort(routeOrder);
    expect(sorted.map((s) => s.id)).toEqual(['a', 'b', 'x', 'c']);
  });
});

describe('command palette', () => {
  const items: CommandItem[] = [
    { id: '1', label: 'Collections', group: 'Pages', hint: 'Finance', keywords: ['dues'] },
    { id: '2', label: 'Record a payment', group: 'Actions', keywords: ['cheque'] },
    { id: '3', label: 'Anil Verma', group: 'People', hint: 'A-101' },
    { id: '4', label: 'Bill items', group: 'Pages' },
  ];

  it('matches labels, hints and keywords, best first', () => {
    expect(scoreCommand(items[0], 'coll')).toBeGreaterThan(scoreCommand(items[0], 'dues'));
    expect(filterCommands(items, 'cheque').map((i) => i.id)).toEqual(['2']);
    expect(filterCommands(items, 'a-101').map((i) => i.id)).toEqual(['3']);
    expect(filterCommands(items, 'zzz')).toEqual([]);
  });

  it('lists actions before pages and hides people until the user types', () => {
    expect(filterCommands(items, '').map((i) => i.id)).toEqual(['2', '1', '4']);
  });
});

describe('mobile tabs', () => {
  it('shows the resident’s main destinations, minus modules the society turned off', () => {
    const portal = PORTALS.resident;
    expect(mobileTabItems(portal, visibleGroups(portal, undefined, 'RESIDENT')).map((i) => i.label)).toEqual(['Overview', 'Bills', 'Pay', 'Amenities']);
    const noPayments = visibleGroups(portal, { PAYMENTS: false }, 'RESIDENT');
    expect(mobileTabItems(portal, noPayments).map((i) => i.label)).toEqual(['Overview', 'Bills', 'Amenities']);
  });

  it('gives staff the reading round and collections, and admins no tab bar', () => {
    expect(mobileTabItems(PORTALS.staff, visibleGroups(PORTALS.staff, undefined, 'STAFF')).map((i) => i.href)).toContain('/staff/reading-round');
    expect(mobileTabItems(PORTALS.admin, visibleGroups(PORTALS.admin, undefined, 'ADMIN'))).toEqual([]);
  });
});

describe('csv export', () => {
  it('quotes commas, quotes and newlines, and neutralises spreadsheet formulas', () => {
    const csv = toCsv(
      [{ a: 'Verma, Anil', b: 'said "hi"', c: '=SUM(A1)', d: -12.5 }],
      [
        { header: 'Name', value: (r) => r.a },
        { header: 'Note', value: (r) => r.b },
        { header: 'Formula', value: (r) => r.c },
        { header: 'Amount', value: (r) => r.d },
      ],
    );
    expect(csv).toBe('Name,Note,Formula,Amount\r\n"Verma, Anil","said ""hi""",\'=SUM(A1),-12.5');
  });

  it('builds readable file names', () => {
    expect(csvFileName('collections', 'Ashiana Greens', 2026, '10')).toBe('metermaestro-collections-ashiana-greens-2026-10.csv');
    expect(csvFileName('readings', undefined, '')).toBe('metermaestro-readings.csv');
  });
});
