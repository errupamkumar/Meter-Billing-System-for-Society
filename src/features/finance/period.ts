/**
 * Report periods for the finance screens: presets (today, this month, this financial year, …)
 * and the financial year, which in India starts in April (configurable in finance settings).
 */
import { toIsoDate } from '@/lib/format';

export interface Range {
  from: string;
  to: string;
}

export type PresetKey = 'today' | 'yesterday' | 'thisMonth' | 'lastMonth' | 'thisQuarter' | 'thisFy' | 'lastFy' | 'custom';

export const PRESETS: { key: PresetKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'thisMonth', label: 'This month' },
  { key: 'lastMonth', label: 'Last month' },
  { key: 'thisQuarter', label: 'This quarter' },
  { key: 'thisFy', label: 'This financial year' },
  { key: 'lastFy', label: 'Last financial year' },
  { key: 'custom', label: 'Custom' },
];

/** First day of the financial year containing `d`. */
export function fyStart(d: Date, startMonth = 4): Date {
  const m = startMonth - 1;
  const year = d.getMonth() >= m ? d.getFullYear() : d.getFullYear() - 1;
  return new Date(year, m, 1);
}

/** "FY 2026–27" */
export function fyLabel(d: Date, startMonth = 4): string {
  const s = fyStart(d, startMonth);
  return startMonth === 1 ? `FY ${s.getFullYear()}` : `FY ${s.getFullYear()}–${String((s.getFullYear() + 1) % 100).padStart(2, '0')}`;
}

export function presetRange(key: PresetKey, now = new Date(), fyStartMonth = 4): Range {
  const y = now.getFullYear();
  const m = now.getMonth();
  const r = (a: Date, b: Date) => ({ from: toIsoDate(a), to: toIsoDate(b) });
  switch (key) {
    case 'today':
      return r(now, now);
    case 'yesterday': {
      const d = new Date(y, m, now.getDate() - 1);
      return r(d, d);
    }
    case 'lastMonth':
      return r(new Date(y, m - 1, 1), new Date(y, m, 0));
    case 'thisQuarter': {
      const qStart = Math.floor(m / 3) * 3;
      return r(new Date(y, qStart, 1), new Date(y, qStart + 3, 0));
    }
    case 'thisFy': {
      const s = fyStart(now, fyStartMonth);
      return r(s, new Date(s.getFullYear() + 1, s.getMonth(), 0));
    }
    case 'lastFy': {
      const s = fyStart(now, fyStartMonth);
      return r(new Date(s.getFullYear() - 1, s.getMonth(), 1), new Date(s.getFullYear(), s.getMonth(), 0));
    }
    case 'thisMonth':
    case 'custom':
    default:
      return r(new Date(y, m, 1), new Date(y, m + 1, 0));
  }
}

/** Moves a day / month / financial-year anchor by `step` periods. */
export function shiftAnchor(anchor: string, granularity: 'DAY' | 'MONTH' | 'YEAR', step: number): string {
  const [y, mo, d] = anchor.split('-').map(Number);
  const date = new Date(y, mo - 1, d);
  if (granularity === 'DAY') date.setDate(date.getDate() + step);
  else if (granularity === 'MONTH') date.setMonth(date.getMonth() + step, 1);
  else date.setFullYear(date.getFullYear() + step);
  return toIsoDate(date);
}

export const todayIso = () => toIsoDate(new Date());
