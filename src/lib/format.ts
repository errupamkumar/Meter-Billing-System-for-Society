/**
 * Formatting helpers. One number format, one date format and one currency (INR) across the app.
 * BigDecimal values may arrive as numbers or strings; everything goes through `toNumber`.
 */
import { format as fmt, formatDistanceToNow, isValid, parseISO } from 'date-fns';
import { site } from '@/config/site';

export type Numeric = number | string | null | undefined;

export function toNumber(value: Numeric): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number.parseFloat(value);
  return Number.isFinite(n) ? n : null;
}

const currencyFormatter = new Intl.NumberFormat(site.locale, {
  style: 'currency',
  currency: site.currency,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** ₹1,23,456.00 — Indian digit grouping. Returns an em dash for missing values. */
export function formatCurrency(value: Numeric, empty = '—'): string {
  const n = toNumber(value);
  return n === null ? empty : currencyFormatter.format(n);
}

export function formatNumber(value: Numeric, maxFractionDigits = 2, empty = '—'): string {
  const n = toNumber(value);
  if (n === null) return empty;
  return new Intl.NumberFormat(site.locale, { maximumFractionDigits: maxFractionDigits }).format(n);
}

/** Fixed decimals, no grouping: for printed bill tables that mirror the legacy layout. */
export function formatFixed(value: Numeric, digits = 2): string {
  const n = toNumber(value);
  return (n ?? 0).toFixed(digits);
}

/**
 * Parse an API date. `yyyy-MM-dd` (Java LocalDate) is read as a local calendar date so it never
 * shifts a day across time zones; date-times use ISO parsing.
 */
export function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : parseISO(value);
  return isValid(d) ? d : null;
}

/** 26 Nov 2026 */
export function formatDate(value: string | null | undefined, empty = '—'): string {
  const d = parseDate(value);
  return d ? fmt(d, 'd MMM yyyy') : empty;
}

/** 26 Nov 2026, 14:05 */
export function formatDateTime(value: string | null | undefined, empty = '—'): string {
  const d = parseDate(value);
  return d ? fmt(d, 'd MMM yyyy, HH:mm') : empty;
}

/** "3 hours ago" */
export function formatRelative(value: string | null | undefined, empty = ''): string {
  const d = parseDate(value);
  return d ? formatDistanceToNow(d, { addSuffix: true }) : empty;
}

/** October 2026 */
export function formatPeriod(year: number | null | undefined, month: number | null | undefined, empty = '—'): string {
  if (!year || !month) return empty;
  return fmt(new Date(year, month - 1, 1), 'MMMM yyyy');
}

/** yyyy-MM-dd for LocalDate parameters */
export function toIsoDate(d: Date): string {
  return fmt(d, 'yyyy-MM-dd');
}

/** yyyy-MM-ddTHH:mm:ss (no zone) for LocalDateTime parameters */
export function toIsoDateTime(d: Date): string {
  return fmt(d, "yyyy-MM-dd'T'HH:mm:ss");
}

/** 'PARTIALLY_PAID' → 'Partially paid' (sentence case, for enum labels) */
export function humanize(value: string | null | undefined, empty = '—'): string {
  if (!value) return empty;
  const s = value.replace(/_/g, ' ').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Two-letter initials for avatars. */
export function initials(name?: string | null, email?: string | null): string {
  const source = (name || '').trim();
  if (source) {
    const parts = source.split(/\s+/);
    return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : source.slice(0, 2)).toUpperCase();
  }
  return (email || 'U').slice(0, 2).toUpperCase();
}

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;
