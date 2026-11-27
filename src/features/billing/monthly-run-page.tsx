'use client';

/**
 * Monthly bill run for a whole complex, wired to POST /api/monthly-billing/generate-for-complex.
 * v1 shipped this page as a mock (it built a dummy bill in the browser and called endpoints that
 * do not exist); the backend service already existed.
 *
 * Units without an OWNER are pre-excluded: the backend rolls back the entire run when any unit
 * cannot be billed (docs/QA-REPORT.md, D-02), so the page sends only billable units.
 */
import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CalendarCog, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/primitives';
import { Checkbox } from '@/components/ui/toggles';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DefinitionList, EmptyState, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { basisLabel, billingApi, previousMonth, useConfigsForComplex } from './api';
import { PeriodPicker } from './period-picker';
import { formatCurrency, formatNumber, formatPeriod, humanize, toIsoDate, toNumber } from '@/lib/format';
import { getErrorMessage } from '@/lib/api/errors';
import { notify } from '@/lib/notify';
import { keys } from '@/lib/query';
import type { MonthlyBillGenerationResponse, Unit } from '@/types/api';
import { useBuildingsInComplex, useComplexLookup, useUnits } from '@/features/property/api';
import { metersApi } from '@/features/meters/api';

const hasOwner = (u: Unit) => (u.residents ?? []).some((r) => r.relationshipType === 'OWNER');

function Calculator({ title, unitLabel }: { title: string; unitLabel: string }) {
  const [qty, setQty] = React.useState('');
  const [rate, setRate] = React.useState('');
  const total = (toNumber(qty) ?? 0) * (toNumber(rate) ?? 0);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] font-medium">{title}</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${title}-qty`}>Consumption ({unitLabel})</Label>
          <Input id={`${title}-qty`} type="number" value={qty} onChange={(e) => setQty(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${title}-rate`}>Cost per {unitLabel} (₹)</Label>
          <Input id={`${title}-rate`} type="number" value={rate} onChange={(e) => setRate(e.target.value)} />
        </div>
      </div>
      <p className="text-[13px] text-subtle">
        Total <span className="font-medium text-foreground tabular">{formatCurrency(total)}</span>
      </p>
    </div>
  );
}

export function MonthlyRunPage() {
  const [complexId, setComplexId] = React.useState<string>();
  const [period, setPeriod] = React.useState(previousMonth);
  const [lastReading, setLastReading] = React.useState('');
  const [currentReading, setCurrentReading] = React.useState('');
  // Everything is included by default (as v1 intended); the user can exclude items or units.
  const [excludedItems, setExcludedItems] = React.useState<Set<string>>(new Set());
  const [excludedUnits, setExcludedUnits] = React.useState<Set<string>>(new Set());
  const [running, setRunning] = React.useState(false);
  const [result, setResult] = React.useState<MonthlyBillGenerationResponse | null>(null);
  const changeComplex = (id: string) => {
    setComplexId(id);
    setExcludedItems(new Set());
    setExcludedUnits(new Set());
    setResult(null);
  };
  const changePeriod = (p: { year: number; month: number }) => {
    setPeriod(p);
    setExcludedItems(new Set());
    setResult(null);
  };

  const complexes = useComplexLookup();
  const buildings = useBuildingsInComplex(complexId);
  const allUnits = useUnits();
  const billingDate = toIsoDate(new Date(period.year, period.month - 1, 1));
  const configs = useConfigsForComplex(complexId, billingDate);
  const commonMeters = useQuery({
    queryKey: [...keys.meters.all, 'common'],
    queryFn: () => metersApi.list(),
    select: (ms) => ms.filter((m) => m.type !== 'UNIT' && m.complexId === complexId),
    enabled: !!complexId,
  });

  const buildingIds = React.useMemo(() => new Set((buildings.data ?? []).map((b) => b.id)), [buildings.data]);
  const units = React.useMemo(() => (allUnits.data ?? []).filter((u) => buildingIds.has(u.buildingId)), [allUnits.data, buildingIds]);

  const itemIds = new Set((configs.data ?? []).map((c) => c.id).filter((id) => !excludedItems.has(id)));
  const unitIds = new Set(units.filter((u) => hasOwner(u) && !excludedUnits.has(u.id)).map((u) => u.id));

  const latestCommonTotal = (commonMeters.data ?? []).reduce((sum, m) => sum + (toNumber(m.lastReading) ?? 0), 0);
  const usage = (toNumber(currentReading) ?? NaN) - (toNumber(lastReading) ?? NaN);
  const readingsInvalid = currentReading !== '' && lastReading !== '' && !(usage >= 0);
  const skipped = units.filter((u) => !hasOwner(u));

  const toggle = (set: Set<string>, id: string) => {
    const n = new Set(set);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  };

  const run = async () => {
    if (!complexId) return;
    setRunning(true);
    setResult(null);
    try {
      const res = await billingApi.monthlyRun({
        complexId,
        billYear: period.year,
        billMonth: period.month,
        totalLastCommonReading: toNumber(lastReading),
        totalCurrentCommonReading: toNumber(currentReading),
        selectedBillItemConfigIds: [...itemIds],
        targetUnitIds: [...unitIds],
      });
      setResult(res);
      notify.success('Monthly run finished', `${res.billsGenerated} new, ${res.billsUpdated} updated`);
    } catch (e) {
      const data = (e as { response?: { data?: MonthlyBillGenerationResponse } }).response?.data;
      notify.error('Monthly run failed', data?.message ?? getErrorMessage(e));
    } finally {
      setRunning(false);
    }
  };

  const canRun = !!complexId && itemIds.size > 0 && unitIds.size > 0 && !readingsInvalid && !running;

  return (
    <>
      <PageHeader
        title="Monthly bill run"
        description="Generate or refresh bills for every billable unit in a complex in one run. Common electricity is shared using the electricity rate in billing settings."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Section title="Complex and period">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="run-complex">Complex</Label>
                <Select value={complexId ?? ''} onValueChange={changeComplex}>
                  <SelectTrigger id="run-complex">
                    <SelectValue placeholder={complexes.isLoading ? 'Loading' : 'Select a complex'} />
                  </SelectTrigger>
                  <SelectContent>
                    {(complexes.data ?? []).map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <PeriodPicker year={period.year} month={period.month} onChange={changePeriod} />
            </div>
          </Section>

          {!complexId ? (
            <Section>
              <EmptyState icon={CalendarCog} title="Select a complex to start" description="Bill items, units and common meters load for the complex you pick." />
            </Section>
          ) : (
            <>
              <Section title="Common electricity" description="Total of all common-area meters in this complex.">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="last-common">Previous total (kWh)</Label>
                    <Input id="last-common" type="number" min={0} value={lastReading} onChange={(e) => setLastReading(e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="current-common">Current total (kWh)</Label>
                    <Input id="current-common" type="number" min={0} value={currentReading} onChange={(e) => setCurrentReading(e.target.value)} aria-invalid={readingsInvalid || undefined} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-medium">Usage</span>
                    <span className={`flex h-9 items-center text-sm tabular ${readingsInvalid ? 'text-destructive' : ''}`}>
                      {readingsInvalid ? 'Current is below previous' : Number.isFinite(usage) ? `${formatNumber(usage)} kWh` : '—'}
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  {commonMeters.data?.length ?? 0} common meters · latest recorded total {formatNumber(latestCommonTotal)} kWh{' '}
                  {latestCommonTotal > 0 && (
                    <button type="button" className="text-primary hover:underline" onClick={() => setCurrentReading(String(latestCommonTotal))}>
                      Use as current total
                    </button>
                  )}
                  . Leave both empty to skip common charges.
                </p>
              </Section>

              <Section title="Bill items" description={`Applicable on ${formatPeriod(period.year, period.month)}. All are included by default.`}>
                {configs.isLoading ? (
                  <LoadingRows rows={3} className="p-0" />
                ) : (configs.data ?? []).length === 0 ? (
                  <p className="text-sm text-subtle">No bill items apply to this complex for the period. Add them under Bill items.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {(configs.data ?? []).map((c) => (
                      <li key={c.id} className="flex items-center gap-2.5">
                        <Checkbox id={`item-${c.id}`} checked={itemIds.has(c.id)} onCheckedChange={() => setExcludedItems((s) => toggle(s, c.id))} />
                        <Label htmlFor={`item-${c.id}`} className="font-normal">
                          {c.description}
                          <span className="ml-2 text-xs text-muted-foreground">
                            {basisLabel(c.calculationBasis)} · ₹{formatNumber(c.rate, 4)} / {c.rateUnit}
                          </span>
                        </Label>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

              <Section title="Units" description={`${unitIds.size} of ${units.length} selected`}>
                {allUnits.isLoading || buildings.isLoading ? (
                  <LoadingRows rows={3} className="p-0" />
                ) : (
                  <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {units.map((u) => {
                      const billable = hasOwner(u);
                      return (
                        <li key={u.id} className="flex items-center gap-2.5">
                          <Checkbox id={`unit-${u.id}`} checked={unitIds.has(u.id)} disabled={!billable} onCheckedChange={() => setExcludedUnits((s) => toggle(s, u.id))} />
                          <Label htmlFor={`unit-${u.id}`} className={`font-normal ${billable ? '' : 'text-muted-foreground'}`}>
                            {u.number}
                            <span className="ml-2 text-xs text-muted-foreground">
                              {billable ? u.buildingName : u.residents?.length ? `No owner (${u.residents.map((r) => humanize(r.relationshipType)).join(', ')})` : 'Vacant'}
                            </span>
                          </Label>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {skipped.length > 0 && (
                  <p className="mt-4 rounded-md border bg-raised/60 px-3 py-2 text-xs text-subtle">
                    {skipped.length} unit{skipped.length === 1 ? ' is' : 's are'} excluded because bills are posted to the unit owner and the server
                    cancels the whole run if any selected unit has none: {skipped.map((u) => u.number).join(', ')}.
                  </p>
                )}
              </Section>
            </>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <Section title="Run">
            <DefinitionList
              columns={1}
              items={[
                { label: 'Period', value: formatPeriod(period.year, period.month) },
                { label: 'Bill items', value: `${itemIds.size} selected` },
                { label: 'Units', value: `${unitIds.size} selected` },
                { label: 'Common usage', value: Number.isFinite(usage) && usage >= 0 ? `${formatNumber(usage)} kWh` : 'Not included' },
              ]}
            />
            <Button className="mt-5 w-full" onClick={() => void run()} disabled={!canRun} loading={running}>
              {!running && <Play />} Generate bills
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">Existing bills for the period are recalculated, not duplicated.</p>
          </Section>

          {result && (
            <Section title="Result">
              <DefinitionList
                columns={1}
                items={[
                  { label: 'New bills', value: result.billsGenerated },
                  { label: 'Updated bills', value: result.billsUpdated },
                  { label: 'Units processed', value: result.unitsProcessed },
                  { label: 'Total billed', value: formatCurrency(result.totalAmountBilled) },
                ]}
              />
              <p className="mt-3 text-xs text-muted-foreground">{result.message}</p>
              <Button variant="secondary" className="mt-4 w-full" asChild>
                <Link href="/staff/generate-bills">Review bills</Link>
              </Button>
            </Section>
          )}

          <Section title="Cost calculators" description="For working out diesel and water costs. These figures are not sent with the run.">
            <div className="flex flex-col gap-6">
              <Calculator title="Diesel" unitLabel="litre" />
              <Calculator title="Water" unitLabel="kL" />
            </div>
          </Section>
        </div>
      </div>
    </>
  );
}
