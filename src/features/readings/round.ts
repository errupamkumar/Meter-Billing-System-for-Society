/**
 * Reading-round helpers (pure). The validation is the same v1 rule as the single-reading form:
 * a non-negative number with up to two decimals. A reading lower than the last one is allowed but
 * the server flags it, so the UI asks for a second confirmation first.
 */
import type { Meter } from '@/types/api';
import { parseDate, toNumber } from '@/lib/format';

export const READING_PATTERN = /^\d+(\.\d{1,2})?$/;

export type ReadingCheck =
  | { kind: 'empty' }
  | { kind: 'invalid'; message: string }
  | { kind: 'ok'; value: number; usage: number | null }
  | { kind: 'lower'; value: number; last: number };

export function checkReading(text: string, last: number | null): ReadingCheck {
  const t = text.trim();
  if (!t) return { kind: 'empty' };
  if (!READING_PATTERN.test(t)) return { kind: 'invalid', message: 'Use a number with up to two decimals' };
  const value = Number.parseFloat(t);
  if (last !== null && value < last) return { kind: 'lower', value, last };
  return { kind: 'ok', value, usage: last === null ? null : Math.round((value - last) * 100) / 100 };
}

/** Has the meter already been read in the given calendar month? */
export function isReadInPeriod(m: Pick<Meter, 'lastReadingYear' | 'lastReadingMonth' | 'lastReadingDate'>, year: number, month: number) {
  if (m.lastReadingYear && m.lastReadingMonth) return m.lastReadingYear === year && m.lastReadingMonth === month;
  const d = parseDate(m.lastReadingDate);
  return !!d && d.getFullYear() === year && d.getMonth() + 1 === month;
}

/** Route order: building, then unit number (numeric-aware), common-area meters last in each group. */
export function routeOrder(a: Meter, b: Meter) {
  const ga = a.buildingName ?? a.complexName ?? '';
  const gb = b.buildingName ?? b.complexName ?? '';
  if (ga !== gb) return ga.localeCompare(gb, undefined, { numeric: true });
  const ua = a.type === 'UNIT' ? 0 : 1;
  const ub = b.type === 'UNIT' ? 0 : 1;
  if (ua !== ub) return ua - ub;
  return (a.unitNumber ?? a.locationDescription).localeCompare(b.unitNumber ?? b.locationDescription, undefined, { numeric: true });
}

/** Group label for the round: building, or the complex for complex-wide common meters. */
export const routeGroup = (m: Meter) => m.buildingName ?? (m.complexName ? `${m.complexName} common areas` : 'Other meters');

export const lastValue = (m: Meter) => toNumber(m.lastReading);
