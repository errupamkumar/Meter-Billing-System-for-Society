'use client';

/**
 * Finance → Unit charges. Exceptions to a charge head for particular units: a different amount
 * (parking ₹300 for a unit with two slots) or an exemption. Without an entry, the unit pays the
 * head's standard rate. Used by bill generation; nothing here is specific to any society.
 */
import * as React from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { House, Pencil, RotateCcw } from 'lucide-react';
import { NumberField, SwitchField, TextField } from '@/components/ui/form';
import { Badge, Label } from '@/components/ui/primitives';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DataTable, matchesQuery, SearchInput, Toolbar, type Column } from '@/components/shared/data-table';
import { FormDialog } from '@/components/shared/dialogs';
import { PageHeader, Section } from '@/components/shared/page';
import { RowActions } from '@/components/shared/row-actions';
import { formatCurrency, formatFixed, toNumber } from '@/lib/format';
import type { UnitChargeOverride, UnitLookup } from '@/types/api';
import { useCan } from '@/features/finance/api';
import { useUnitLookup } from '@/features/property/api';
import { basisLabel, monthlyCharge, useBillItemConfigs, useUnitChargeMutations, useUnitCharges } from './api';

const schema = z
  .object({
    excluded: z.boolean(),
    amount: z.number({ error: 'Enter the amount' }).min(0, 'Use 0 or more').nullable().optional(),
    note: z.string().trim().max(200, 'Keep the note under 200 characters').nullable().optional(),
  })
  .refine((v) => v.excluded || (v.amount !== null && v.amount !== undefined), { message: 'Enter the amount, or exempt the unit', path: ['amount'] });
type Values = z.infer<typeof schema>;

interface Row {
  unit: UnitLookup;
  override?: UnitChargeOverride;
  standard: number | null;
}

export function UnitChargesPage() {
  const heads = useBillItemConfigs();
  const units = useUnitLookup();
  const canEdit = useCan().billing('BILLING_CONFIGURE');
  const choosable = (heads.data ?? []).filter((h) => h.calculationBasis !== 'USAGE' && h.calculationBasis !== 'COMPLEX_WEIGHTED_CAPACITY');
  const [headId, setHeadId] = React.useState<string>('');
  const head = choosable.find((h) => h.id === headId) ?? choosable[0];
  const overrides = useUnitCharges(head?.id);
  const { save, remove } = useUnitChargeMutations();
  const [query, setQuery] = React.useState('');
  const [editing, setEditing] = React.useState<Row | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema) });

  const standardFor = (u: UnitLookup) => {
    if (!head) return null;
    const rate = toNumber(head.rate) ?? 0;
    if (head.calculationBasis === 'AREA') return monthlyCharge(rate, toNumber(u.areaSqFt) ?? 0, head.ratePeriod);
    if (head.calculationBasis === 'FIXED_AMOUNT') return monthlyCharge(rate, 1, head.ratePeriod);
    return null; // percentage heads depend on the other heads on the bill
  };

  const byUnit = new Map((overrides.data ?? []).map((o) => [o.unitId, o]));
  const rows: Row[] = (units.data ?? [])
    .map((unit) => ({ unit, override: byUnit.get(unit.id), standard: standardFor(unit) }))
    .filter((r) => matchesQuery(query, r.unit.number, r.unit.residentName, r.override?.note))
    .sort((a, b) => Number(!!b.override) - Number(!!a.override) || a.unit.number.localeCompare(b.unit.number, undefined, { numeric: true }));

  const openEdit = (r: Row) => {
    setEditing(r);
    form.reset({
      excluded: r.override?.excluded ?? false,
      amount: r.override?.amount !== undefined && r.override?.amount !== null ? toNumber(r.override.amount) : r.standard !== null ? Math.round(r.standard * 100) / 100 : null,
      note: r.override?.note ?? '',
    });
  };

  const onSubmit = (v: Values) => {
    if (!editing || !head) return;
    save.mutate(
      { unitId: editing.unit.id, billItemConfigId: head.id, excluded: v.excluded, amount: v.excluded ? null : (v.amount ?? 0), note: v.note || null },
      { onSuccess: () => setEditing(null) },
    );
  };

  const charge = (r: Row) => {
    if (r.override?.excluded) return <Badge tone="neutral">Exempt</Badge>;
    if (r.override) return <span className="font-medium">{formatCurrency(r.override.amount)}</span>;
    return r.standard === null ? <span className="text-muted-foreground">Standard</span> : <span className="text-subtle">{formatCurrency(r.standard)}</span>;
  };

  const columns: Column<Row>[] = [
    {
      key: 'unit',
      header: 'Unit',
      cell: (r) => (
        <div className="flex flex-col">
          <span className="font-medium">{r.unit.number}</span>
          <span className="text-xs text-muted-foreground">{r.unit.residentName ?? 'No resident'}</span>
        </div>
      ),
    },
    { key: 'area', header: 'Area', align: 'right', cell: (r) => <span className="text-subtle">{formatFixed(r.unit.areaSqFt, 0)} sq ft</span> },
    { key: 'charge', header: 'Monthly charge', align: 'right', cell: charge },
    { key: 'kind', header: 'Source', cell: (r) => (r.override ? <Badge tone="info">Unit-specific</Badge> : <span className="text-muted-foreground">Standard rate</span>) },
    { key: 'note', header: 'Note', cell: (r) => <span className="text-subtle">{r.override?.note ?? ''}</span> },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (r) =>
        canEdit ? (
          <RowActions
            label={`Actions for ${r.unit.number}`}
            actions={[
              { label: 'Set unit charge', icon: Pencil, onSelect: () => openEdit(r) },
              ...(r.override ? [{ label: 'Back to standard rate', icon: RotateCcw, onSelect: () => remove.mutate(r.override!.id) }] : []),
            ]}
          />
        ) : null,
    },
  ];

  const excluded = useWatch({ control: form.control, name: 'excluded' });

  return (
    <>
      <PageHeader
        title="Unit charges"
        description="Exceptions to a charge head for particular units: a different amount (such as parking slots) or an exemption. Other units pay the standard rate."
      />
      <Section flush>
        <Toolbar>
          <div className="flex min-w-64 flex-col gap-1">
            <Label htmlFor="unit-charge-head">Charge head</Label>
            <Select value={head?.id ?? ''} onValueChange={setHeadId}>
              <SelectTrigger id="unit-charge-head" aria-label="Charge head">
                <SelectValue placeholder={heads.isLoading ? 'Loading…' : 'Add a charge head first'} />
              </SelectTrigger>
              <SelectContent>
                {choosable.map((h) => (
                  <SelectItem key={h.id} value={h.id}>
                    {h.description} · {basisLabel(h.calculationBasis)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <SearchInput value={query} onChange={setQuery} placeholder="Search units" />
          <span className="text-[13px] text-muted-foreground sm:ml-auto">{byUnit.size} unit-specific</span>
        </Toolbar>
        <DataTable
          caption="Unit charges"
          columns={columns}
          rows={rows}
          getRowId={(r) => r.unit.id}
          loading={units.isLoading || heads.isLoading || overrides.isLoading}
          error={units.error ?? heads.error ?? overrides.error}
          onRetry={() => void Promise.all([units.refetch(), heads.refetch(), overrides.refetch()])}
          empty={{ icon: House, title: 'No units yet', description: 'Add units under Administration → Units.' }}
        />
      </Section>

      <FormDialog
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        title={`${head?.description ?? 'Charge'} for ${editing?.unit.number ?? ''}`}
        description={editing?.standard !== null && editing ? `Standard rate for this unit: ${formatCurrency(editing.standard)} a month.` : undefined}
        form={form}
        onSubmit={onSubmit}
        submitLabel="Save unit charge"
        pending={save.isPending}
      >
        <SwitchField<Values> name="excluded" label="Exempt this unit" description="The head is left off this unit's bill (or printed as zero)" />
        {!excluded && <NumberField<Values> name="amount" label="Monthly amount (₹)" step="0.01" min={0} required />}
        <TextField<Values> name="note" label="Note" placeholder="Two-wheeler and car slot" />
      </FormDialog>
    </>
  );
}
