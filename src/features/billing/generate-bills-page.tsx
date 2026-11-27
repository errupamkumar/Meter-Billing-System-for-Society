'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, FileText, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/primitives';
import { Checkbox } from '@/components/ui/toggles';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DataTable, type Column } from '@/components/shared/data-table';
import { EmptyState, PageHeader, Section } from '@/components/shared/page';
import { BILL_STATUS, StatusBadge } from '@/components/shared/status';
import { formatCurrency, formatPeriod } from '@/lib/format';
import { getErrorMessage } from '@/lib/api/errors';
import { notify } from '@/lib/notify';
import { keys } from '@/lib/query';
import type { Bill, UnitBillingStatus } from '@/types/api';
import { useBuildingsInComplex, useComplexLookup, useUnitsInBuilding } from '@/features/property/api';
import { billingApi, previousMonth } from './api';
import { BillDocument, BillStatusLine, DocumentActions } from './bill-document';
import { PeriodPicker } from './period-picker';

type Scope = 'UNIT' | 'BUILDING' | 'COMPLEX';
const SCOPES: { value: Scope; label: string }[] = [
  { value: 'UNIT', label: 'Single unit' },
  { value: 'BUILDING', label: 'Entire building' },
  { value: 'COMPLEX', label: 'Entire complex' },
];

/** The server returns an empty 500 for generation errors; these are the two causes in BillingService. */
const GENERATION_HINT = 'Check that bill items apply to this unit for the period and that the unit has an owner assigned.';

export function GenerateBillsPage() {
  const qc = useQueryClient();
  const [scope, setScope] = React.useState<Scope>('UNIT');
  const [complexId, setComplexId] = React.useState<string>();
  const [buildingId, setBuildingId] = React.useState<string>();
  const [unitId, setUnitId] = React.useState<string>();
  const [period, setPeriod] = React.useState(previousMonth);
  const [eligible, setEligible] = React.useState<UnitBillingStatus[] | null>(null);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [fetching, setFetching] = React.useState(false);
  const [generating, setGenerating] = React.useState<Set<string>>(new Set());
  const [preview, setPreview] = React.useState<Bill | null>(null);
  const [failure, setFailure] = React.useState<string | null>(null);

  const complexes = useComplexLookup();
  const buildings = useBuildingsInComplex(complexId);
  const units = useUnitsInBuilding(scope === 'UNIT' ? buildingId : undefined);

  const resetResults = () => {
    setEligible(null);
    setSelected(new Set());
    setPreview(null);
    setFailure(null);
  };

  const missingSelection =
    (scope === 'UNIT' && !unitId && 'Select a unit') ||
    (scope === 'BUILDING' && !buildingId && 'Select a building') ||
    (scope === 'COMPLEX' && !complexId && 'Select a complex') ||
    null;

  const fetchEligible = async () => {
    if (missingSelection) {
      notify.error(missingSelection);
      return;
    }
    setFetching(true);
    resetResults();
    try {
      const data = await billingApi.eligibleUnits({
        ...period,
        complexId: scope === 'COMPLEX' ? complexId : undefined,
        buildingId: scope === 'BUILDING' ? buildingId : undefined,
        unitId: scope === 'UNIT' ? unitId : undefined,
      });
      setEligible(data);
    } catch (e) {
      notify.error('Could not load units', getErrorMessage(e));
    } finally {
      setFetching(false);
    }
  };

  /** Generate one bill; updates the row status in place (same as v1). */
  const generateOne = async (u: UnitBillingStatus): Promise<Bill | null> => {
    setGenerating((s) => new Set(s).add(u.unitId));
    try {
      const bill = await billingApi.generate({ unitId: u.unitId, ...period });
      setEligible((rows) => rows?.map((r) => (r.unitId === u.unitId ? { ...r, currentBillStatus: bill.status, existingBillId: bill.id } : r)) ?? null);
      return bill;
    } catch (e) {
      const msg = getErrorMessage(e, GENERATION_HINT);
      setFailure(`Unit ${u.unitNumber}: ${msg}`);
      notify.error(`Bill generation failed for unit ${u.unitNumber}`, msg);
      return null;
    } finally {
      setGenerating((s) => {
        const n = new Set(s);
        n.delete(u.unitId);
        return n;
      });
    }
  };

  const invalidateAfterGeneration = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: keys.billing.myBills }),
      qc.invalidateQueries({ queryKey: keys.dashboard.admin }),
      qc.invalidateQueries({ queryKey: keys.dashboard.staff }),
      qc.invalidateQueries({ queryKey: ['billing', 'unit'] }),
    ]);

  const handleGenerate = async (u: UnitBillingStatus) => {
    setFailure(null);
    const bill = await generateOne(u);
    if (bill) {
      setPreview(bill);
      notify.success(`Bill generated for unit ${u.unitNumber}`, formatPeriod(period.year, period.month));
      await invalidateAfterGeneration();
    }
  };

  /** Sequential batch generation, like v1: one request at a time, then a summary. */
  const handleBatch = async () => {
    if (!eligible) return;
    setFailure(null);
    const targets = eligible.filter((u) => selected.has(u.unitId));
    let ok = 0;
    let last: Bill | null = null;
    for (const u of targets) {
      const bill = await generateOne(u);
      if (bill) {
        ok++;
        last = bill;
      }
    }
    setSelected(new Set());
    if (last) setPreview(last);
    await invalidateAfterGeneration();
    const failed = targets.length - ok;
    if (failed > 0) notify.error(`${ok} bills generated, ${failed} failed`, GENERATION_HINT);
    else notify.success(`${ok} bills generated`, formatPeriod(period.year, period.month));
  };

  const viewBill = async (billId: string) => {
    try {
      setPreview(await billingApi.bill(billId));
      setFailure(null);
    } catch (e) {
      notify.error('Could not load the bill', getErrorMessage(e));
    }
  };

  const busy = fetching || generating.size > 0;
  const allSelected = !!eligible?.length && selected.size === eligible.length;

  const columns: Column<UnitBillingStatus>[] = [
    {
      key: 'select',
      header: (
        <Checkbox
          aria-label="Select all units"
          checked={allSelected ? true : selected.size > 0 ? 'indeterminate' : false}
          onCheckedChange={() => setSelected(allSelected ? new Set() : new Set(eligible?.map((u) => u.unitId)))}
          disabled={busy}
        />
      ),
      className: 'w-10',
      cell: (u) => (
        <Checkbox
          aria-label={`Select unit ${u.unitNumber}`}
          checked={selected.has(u.unitId)}
          onCheckedChange={() =>
            setSelected((s) => {
              const n = new Set(s);
              if (n.has(u.unitId)) n.delete(u.unitId);
              else n.add(u.unitId);
              return n;
            })
          }
          disabled={busy}
        />
      ),
    },
    { key: 'unit', header: 'Unit', cell: (u) => <span className="font-medium">{u.unitNumber}</span> },
    { key: 'resident', header: 'Resident', cell: (u) => u.residentName || <span className="text-muted-foreground">Vacant</span> },
    { key: 'building', header: 'Building', cell: (u) => u.buildingName ?? '—' },
    { key: 'status', header: 'Bill status', cell: (u) => <StatusBadge map={BILL_STATUS} value={u.currentBillStatus ?? 'NOT_GENERATED'} /> },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (u) => (
        <div className="flex justify-end gap-1">
          {(u.currentBillStatus ?? 'NOT_GENERATED') === 'NOT_GENERATED' && (
            <Button size="sm" variant="secondary" onClick={() => void handleGenerate(u)} loading={generating.has(u.unitId)} disabled={busy && !generating.has(u.unitId)}>
              Generate
            </Button>
          )}
          {u.existingBillId && (
            <Button size="sm" variant="ghost" onClick={() => void viewBill(u.existingBillId!)} aria-label={`View bill for unit ${u.unitNumber}`}>
              <Eye /> View
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Generate bills" description="Pick who to bill and the period, check which units already have a bill, then generate." />

      <Section className="no-print mb-6" title="What to bill">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="scope">Scope</Label>
            <Select
              value={scope}
              onValueChange={(v) => {
                setScope(v as Scope);
                setBuildingId(undefined);
                setUnitId(undefined);
                resetResults();
              }}
            >
              <SelectTrigger id="scope">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SCOPES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="complex">Complex</Label>
            <Select
              value={complexId ?? ''}
              onValueChange={(v) => {
                setComplexId(v);
                setBuildingId(undefined);
                setUnitId(undefined);
                resetResults();
              }}
            >
              <SelectTrigger id="complex">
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
          {scope !== 'COMPLEX' && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="building">Building</Label>
              <Select
                value={buildingId ?? ''}
                onValueChange={(v) => {
                  setBuildingId(v);
                  setUnitId(undefined);
                  resetResults();
                }}
                disabled={!complexId}
              >
                <SelectTrigger id="building">
                  <SelectValue placeholder={!complexId ? 'Select a complex first' : 'Select a building'} />
                </SelectTrigger>
                <SelectContent>
                  {(buildings.data ?? []).map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {scope === 'UNIT' && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="unit">Unit</Label>
              <Select
                value={unitId ?? ''}
                onValueChange={(v) => {
                  setUnitId(v);
                  resetResults();
                }}
                disabled={!buildingId}
              >
                <SelectTrigger id="unit">
                  <SelectValue placeholder={!buildingId ? 'Select a building first' : 'Select a unit'} />
                </SelectTrigger>
                <SelectContent>
                  {(units.data ?? []).map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.residentName ? `${u.number} · ${u.residentName}` : u.number}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <PeriodPicker
            year={period.year}
            month={period.month}
            onChange={(p) => {
              setPeriod(p);
              resetResults();
            }}
          />
        </div>
        <div className="mt-5 flex items-center gap-3">
          <Button onClick={() => void fetchEligible()} loading={fetching} disabled={generating.size > 0}>
            {!fetching && <Play />} {scope === 'UNIT' ? 'Check unit status' : 'Find units to bill'}
          </Button>
          <span className="text-[13px] text-muted-foreground">Period: {formatPeriod(period.year, period.month)}</span>
        </div>
      </Section>

      {eligible && (
        <Section
          className="no-print mb-6"
          flush
          title={`Units for ${formatPeriod(period.year, period.month)}`}
          description={`${eligible.length} unit${eligible.length === 1 ? '' : 's'} · ${selected.size} selected`}
          actions={
            <Button onClick={() => void handleBatch()} disabled={busy || selected.size === 0} loading={generating.size > 0 && selected.size > 0}>
              Generate {selected.size > 0 ? selected.size : ''} selected
            </Button>
          }
        >
          <DataTable
            caption="Units eligible for billing"
            columns={columns}
            rows={eligible}
            getRowId={(u) => u.unitId}
            empty={{ icon: FileText, title: 'No units found for this selection' }}
          />
        </Section>
      )}

      {failure && !preview && (
        <div role="alert" className="no-print mb-6 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-[13px] text-destructive">
          {failure}
        </div>
      )}

      {preview ? (
        <Section
          title={`Bill for unit ${preview.unitDetails?.number ?? ''}`}
          description={<BillStatusLine bill={preview} />}
          actions={<DocumentActions elementId="bill-document" fileName={`Bill-${preview.billNumber.replace(/\//g, '-')}.pdf`} />}
        >
          <div className="mb-3 text-[13px] text-subtle no-print">
            Amount due <span className="font-medium text-foreground tabular">{formatCurrency(preview.amountDue)}</span>
          </div>
          <BillDocument bill={preview} />
        </Section>
      ) : (
        !eligible && (
          <Section className="no-print">
            <EmptyState icon={FileText} title="No bill selected" description="Generated bills open here for review, printing and PDF download." />
          </Section>
        )
      )}
    </>
  );
}
