'use client';

/**
 * Building blocks shared by the finance screens: amounts, change indicators, the period bar used by
 * every report, and the permission gate.
 */
import * as React from 'react';
import { ArrowDownRight, ArrowUpRight, Lock, Printer } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency, formatNumber } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/primitives';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/toggles';
import { EmptyState, LoadingRows, Section } from '@/components/shared/page';
import { useCan, type FinanceModule, type Permission } from './api';
import { PRESETS, presetRange, type PresetKey, type Range } from './period';

/** Money with tabular figures; negatives in the destructive colour when `signed`. */
export function Amount({ value, signed, className, muted }: { value: number | null | undefined; signed?: boolean; className?: string; muted?: boolean }) {
  if (value === null || value === undefined) return <span className="text-muted-foreground">—</span>;
  return (
    <span className={cn('tabular whitespace-nowrap', signed && value < 0 && 'text-destructive', muted && 'text-muted-foreground', className)}>
      {formatCurrency(value)}
    </span>
  );
}

/** Ledger-style balance: "₹1,250.00 Dr" / "₹300.00 Cr" from a debit-positive number. */
export function DrCr({ value, className }: { value: number | null | undefined; className?: string }) {
  if (value === null || value === undefined) return <span className="text-muted-foreground">—</span>;
  if (value === 0) return <span className={cn('tabular text-muted-foreground', className)}>{formatCurrency(0)}</span>;
  return (
    <span className={cn('tabular whitespace-nowrap', className)}>
      {formatCurrency(Math.abs(value))} <span className="text-xs text-muted-foreground">{value > 0 ? 'Dr' : 'Cr'}</span>
    </span>
  );
}

/** Change against the comparison period. Colour follows whether up is good for this figure. */
export function Delta({ current, previous, higherIsBetter = true, className }: { current: number; previous: number | null | undefined; higherIsBetter?: boolean; className?: string }) {
  if (previous === null || previous === undefined) return null;
  if (previous === 0) {
    return current === 0 ? <span className={cn('text-xs whitespace-nowrap text-muted-foreground', className)}>No change</span> : <span className={cn('text-xs whitespace-nowrap text-muted-foreground', className)}>New</span>;
  }
  const pct = ((current - previous) / Math.abs(previous)) * 100;
  if (Math.abs(pct) < 0.05) return <span className={cn('text-xs whitespace-nowrap text-muted-foreground', className)}>No change</span>;
  const up = pct > 0;
  const good = up === higherIsBetter;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-xs whitespace-nowrap tabular', good ? 'text-success' : 'text-destructive', className)}>
      <Icon className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
      {formatNumber(Math.abs(pct), 1)}%<span className="sr-only">{up ? ' higher' : ' lower'}</span>
    </span>
  );
}

/**
 * Period picker for reports: preset + from/to dates + optional comparison switch + print.
 * Controlled; emits a new range whenever anything changes.
 */
export function PeriodBar({
  range,
  onRange,
  preset,
  onPreset,
  compare,
  onCompare,
  asOf,
  fyStartMonth = 4,
  actions,
}: {
  range: Range;
  onRange: (r: Range) => void;
  preset: PresetKey;
  onPreset: (p: PresetKey) => void;
  compare?: boolean;
  onCompare?: (v: boolean) => void;
  /** Balance-sheet style: a single "as of" date (uses range.to). */
  asOf?: boolean;
  fyStartMonth?: number;
  actions?: React.ReactNode;
}) {
  return (
    <div className="no-print mb-6 flex flex-col gap-3 rounded-lg border bg-card px-5 py-4 lg:flex-row lg:flex-wrap lg:items-end">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="period-preset">Period</Label>
        <Select
          value={preset}
          onValueChange={(v) => {
            const p = v as PresetKey;
            onPreset(p);
            if (p !== 'custom') onRange(presetRange(p, new Date(), fyStartMonth));
          }}
        >
          <SelectTrigger id="period-preset" className="lg:w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PRESETS.map((p) => (
              <SelectItem key={p.key} value={p.key}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {!asOf && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="period-from">From</Label>
          <Input
            id="period-from"
            type="date"
            value={range.from}
            max={range.to}
            onChange={(e) => {
              onPreset('custom');
              if (e.target.value) onRange({ ...range, from: e.target.value });
            }}
            className="lg:w-40"
          />
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="period-to">{asOf ? 'As of' : 'To'}</Label>
        <Input
          id="period-to"
          type="date"
          value={range.to}
          min={asOf ? undefined : range.from}
          onChange={(e) => {
            onPreset('custom');
            if (e.target.value) onRange({ ...range, to: e.target.value });
          }}
          className="lg:w-40"
        />
      </div>
      {onCompare && (
        <div className="flex h-9 items-center gap-2">
          <Switch id="period-compare" checked={!!compare} onCheckedChange={onCompare} />
          <Label htmlFor="period-compare" className="font-normal">
            {asOf ? 'Compare with a year earlier' : 'Compare with previous period'}
          </Label>
        </div>
      )}
      <div className="flex gap-2 lg:ml-auto">
        {actions}
        <Button variant="secondary" onClick={() => window.print()}>
          <Printer /> Print
        </Button>
      </div>
    </div>
  );
}

/** Renders children only when the user holds the permission (and the finance module is on). */
export function Gate({ permission, module, children, fallback }: { permission?: Permission; module?: FinanceModule; children: React.ReactNode; fallback?: React.ReactNode }) {
  const { can, billing, module: hasModule, loading, me } = useCan();
  if (loading) {
    return (
      <Section>
        <LoadingRows />
      </Section>
    );
  }
  if (me?.accountingEnabled === false && permission && !can(permission)) {
    // Accounting is off for the society: maintenance billing still works, so point there.
    return (
      fallback ?? (
        <Section>
          <EmptyState
            icon={Lock}
            title="Accounting is turned off for this society"
            description="Maintenance billing still works. An administrator can turn accounting on in Administration → Society → Modules."
            action={
              billing('FINANCE_VIEW') ? (
                <a href="/finance/maintenance/collections" className="text-[13px] text-primary hover:underline">
                  Go to maintenance collections
                </a>
              ) : undefined
            }
          />
        </Section>
      )
    );
  }
  if ((permission && !can(permission)) || (module && !hasModule(module))) {
    return (
      fallback ?? (
        <Section>
          <EmptyState
            icon={Lock}
            title={module && !hasModule(module) ? 'This module is turned off' : 'You do not have access to this page'}
            description={module && !hasModule(module) ? 'An administrator can turn it on in Finance settings → Modules.' : 'Ask your society administrator to grant the permission in Finance settings → Roles and permissions.'}
          />
        </Section>
      )
    );
  }
  return <>{children}</>;
}

/** Label/value pair for statement totals. */
export function TotalLine({ label, value, previous, strong, signed }: { label: string; value: number; previous?: number | null; strong?: boolean; signed?: boolean }) {
  return (
    <div className={cn('flex items-baseline justify-between gap-4 px-5 py-2.5', strong && 'border-t font-medium')}>
      <span>{label}</span>
      <span className="flex items-baseline gap-6">
        {previous !== undefined && <Amount value={previous} muted signed={signed} className="w-32 text-right" />}
        <Amount value={value} signed={signed} className="w-32 text-right" />
      </span>
    </div>
  );
}
