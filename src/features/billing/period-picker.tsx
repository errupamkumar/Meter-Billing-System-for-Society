'use client';

import { Label } from '@/components/ui/primitives';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MONTHS } from '@/lib/format';
import { billingYears } from './api';

/** Billing month + year selects (v1 offered the current year and the four before). */
export function PeriodPicker({
  year,
  month,
  onChange,
  disabled,
}: {
  year: number;
  month: number;
  onChange: (p: { year: number; month: number }) => void;
  disabled?: boolean;
}) {
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="period-month">Billing month</Label>
        <Select value={String(month)} onValueChange={(v) => onChange({ year, month: Number(v) })} disabled={disabled}>
          <SelectTrigger id="period-month">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MONTHS.map((m, i) => (
              <SelectItem key={m} value={String(i + 1)}>
                {m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="period-year">Billing year</Label>
        <Select value={String(year)} onValueChange={(v) => onChange({ year: Number(v), month })} disabled={disabled}>
          <SelectTrigger id="period-year">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {billingYears().map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </>
  );
}
