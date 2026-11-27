import { differenceInDays, format } from 'date-fns';
import { parseDate, toNumber } from '@/lib/format';
import type { MeterReading } from '@/types/api';

export interface UsageEntry extends MeterReading {
  usageSinceLast?: number;
  daysSinceLast?: number;
}

/**
 * v1 usage rule, unchanged: sort newest first; usage = this reading − the previous one, only when
 * both dates are valid and the value did not go down (a drop is a flagged reading, not usage).
 */
export function calculateUsage(history: MeterReading[] | undefined): UsageEntry[] {
  if (!history) return [];
  const sorted = [...history].sort((a, b) => (parseDate(b.readingDate)?.getTime() ?? 0) - (parseDate(a.readingDate)?.getTime() ?? 0));
  return sorted.map((entry, i, arr) => {
    const out: UsageEntry = { ...entry };
    const prev = arr[i + 1];
    if (prev) {
      const cur = toNumber(entry.readingValue);
      const before = toNumber(prev.readingValue);
      const d1 = parseDate(entry.readingDate);
      const d0 = parseDate(prev.readingDate);
      if (d1 && d0 && cur !== null && before !== null && cur >= before) {
        out.usageSinceLast = cur - before;
        out.daysSinceLast = differenceInDays(d1, d0);
      }
    }
    return out;
  });
}

/** Chart series, oldest first, one point per reading period. */
export function usageSeries(entries: UsageEntry[]) {
  return entries
    .filter((e) => e.usageSinceLast !== undefined && e.usageSinceLast >= 0)
    .map((e) => {
      const d = e.readingYear && e.readingMonth ? new Date(e.readingYear, e.readingMonth - 1, 1) : parseDate(e.readingDate);
      return { period: d ? format(d, "MMM ''yy") : '', usage: e.usageSinceLast as number };
    })
    .reverse();
}
