import { describe, expect, it } from 'vitest';
import { formatCurrency, formatDate, formatNumber, formatPeriod, humanize, initials, parseDate, toIsoDate, toNumber } from '@/lib/format';

describe('toNumber', () => {
  it('accepts BigDecimal values sent as numbers or strings', () => {
    expect(toNumber(6355)).toBe(6355);
    expect(toNumber('281.25')).toBe(281.25);
  });
  it('returns null for missing or invalid values', () => {
    expect(toNumber(null)).toBeNull();
    expect(toNumber(undefined)).toBeNull();
    expect(toNumber('')).toBeNull();
    expect(toNumber('abc')).toBeNull();
  });
});

describe('formatCurrency', () => {
  it('formats INR with Indian digit grouping', () => {
    expect(formatCurrency(123456.5)).toBe('₹1,23,456.50');
    expect(formatCurrency('6355')).toBe('₹6,355.00');
  });
  it('uses an em dash for missing values', () => {
    expect(formatCurrency(null)).toBe('—');
  });
});

describe('formatNumber', () => {
  it('caps fraction digits', () => {
    expect(formatNumber(4587.456)).toBe('4,587.46');
    expect(formatNumber(2000, 0)).toBe('2,000');
  });
});

describe('parseDate', () => {
  it('reads Java LocalDate as a local calendar date (no time-zone shift)', () => {
    const d = parseDate('2026-12-11')!;
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 11, 11]);
  });
  it('reads LocalDateTime values', () => {
    const d = parseDate('2026-10-26T09:15:00')!;
    expect(d.getHours()).toBe(9);
  });
  it('rejects garbage', () => {
    expect(parseDate('not a date')).toBeNull();
    expect(parseDate(null)).toBeNull();
  });
});

describe('date and period labels', () => {
  it('formats dates consistently', () => {
    expect(formatDate('2026-12-11')).toBe('11 Dec 2026');
    expect(formatDate(undefined)).toBe('—');
  });
  it('formats billing periods', () => {
    expect(formatPeriod(2026, 10)).toBe('October 2026');
    expect(formatPeriod(null, 10)).toBe('—');
  });
  it('round-trips ISO dates', () => {
    expect(toIsoDate(new Date(2026, 3, 1))).toBe('2026-04-01');
  });
});

describe('humanize and initials', () => {
  it('turns enums into sentence case', () => {
    expect(humanize('PARTIALLY_PAID')).toBe('Partially paid');
    expect(humanize('GENERAL_MAINTENANCE')).toBe('General maintenance');
  });
  it('builds avatar initials', () => {
    expect(initials('Anil Verma')).toBe('AV');
    expect(initials('', 'res1@soca.com')).toBe('RE');
  });
});
