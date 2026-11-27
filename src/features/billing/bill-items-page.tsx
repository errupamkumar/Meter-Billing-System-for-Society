'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FileText, Pencil, Plus, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NumberField, SelectField, SwitchField, TextField } from '@/components/ui/form';
import { Badge } from '@/components/ui/primitives';
import { DataTable, matchesQuery, SearchInput, Toolbar, type Column } from '@/components/shared/data-table';
import { ConfirmDialog, FormDialog } from '@/components/shared/dialogs';
import { PageHeader, Section } from '@/components/shared/page';
import { RowActions } from '@/components/shared/row-actions';
import { formatDate, formatNumber, toIsoDate } from '@/lib/format';
import { getErrorMessage } from '@/lib/api/errors';
import { notify } from '@/lib/notify';
import { keys } from '@/lib/query';
import type { BillItemConfig } from '@/types/api';
import { useComplexLookup } from '@/features/property/api';
import {
  basisLabel,
  billingApi,
  BUILDING_TYPES,
  CALCULATION_BASES,
  configDeleteMessage,
  RATE_UNITS,
  useBillItemConfigs,
  useBillItemMutations,
} from './api';

const schema = z
  .object({
    description: z.string().trim().min(3, 'Description must be at least 3 characters'),
    housingComplexId: z.string().nullable().optional(),
    buildingType: z.string().nullable().optional(),
    rate: z.string().trim().refine((v) => v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0, 'Rate must be zero or more'),
    rateUnit: z.string().min(1, 'Rate unit is required'),
    calculationBasis: z.enum(['AREA', 'FIXED_AMOUNT', 'USAGE', 'COMPLEX_WEIGHTED_CAPACITY', 'OTHER']),
    taxable: z.boolean(),
    validFrom: z.string().min(1, 'Valid-from date is required'),
    validUntil: z.string().nullable().optional(),
    displayOrder: z.number().int('Use a whole number').min(0, 'Use 0 or more').nullable().optional(),
    sacCode: z.string().nullable().optional(),
  })
  .refine((d) => !d.validUntil || d.validUntil >= d.validFrom, { message: 'Valid-until cannot be before valid-from', path: ['validUntil'] });
type Values = z.infer<typeof schema>;

export function BillItemsPage() {
  const configs = useBillItemConfigs();
  const complexes = useComplexLookup();
  const qc = useQueryClient();
  const [query, setQuery] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<BillItemConfig | null>(null);
  const [deleting, setDeleting] = React.useState<BillItemConfig | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema) });
  const { create, update } = useBillItemMutations(() => setOpen(false));
  const remove = useMutation({
    mutationFn: billingApi.deleteConfig,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: keys.billing.configs });
      notify.success('Bill item deleted');
      setDeleting(null);
    },
    onError: (err) => notify.error('Could not delete the bill item', configDeleteMessage(err, getErrorMessage(err))),
  });

  const complexName = (id?: string | null) => (id ? complexes.data?.find((c) => c.id === id)?.name ?? 'Specific complex' : 'All complexes');

  const openForm = (c: BillItemConfig | null) => {
    setEditing(c);
    const nextOrder = ((configs.data?.length ?? 0) + 1) * 10; // v1 default ordering
    form.reset({
      description: c?.description ?? '',
      housingComplexId: c?.housingComplexId ?? null,
      buildingType: c?.buildingType ?? null,
      rate: c ? String(c.rate ?? '0') : '0',
      rateUnit: c?.rateUnit ?? 'sq.ft.',
      calculationBasis: c?.calculationBasis ?? 'AREA',
      taxable: c ? !!c.taxable : true,
      validFrom: c?.validFrom ?? toIsoDate(new Date()),
      validUntil: c?.validUntil ?? null,
      displayOrder: c?.displayOrder ?? nextOrder,
      sacCode: c?.sacCode ?? null,
    });
    setOpen(true);
  };

  const onSubmit = (v: Values) => {
    const body = {
      description: v.description,
      housingComplexId: v.housingComplexId || null,
      buildingType: v.buildingType || null,
      rate: v.rate,
      rateUnit: v.rateUnit,
      calculationBasis: v.calculationBasis,
      taxable: v.taxable,
      validFrom: v.validFrom,
      validUntil: v.validUntil || null,
      displayOrder: v.displayOrder ?? 0,
      sacCode: v.sacCode || null,
    };
    if (editing) update.mutate({ ...body, id: editing.id });
    else create.mutate(body);
  };

  const rows = [...(configs.data ?? [])]
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    .filter((c) => matchesQuery(query, c.description, c.buildingType, c.sacCode, basisLabel(c.calculationBasis)));

  const today = toIsoDate(new Date());
  const isActiveConfig = (c: BillItemConfig) => c.validFrom <= today && (!c.validUntil || c.validUntil >= today);

  const columns: Column<BillItemConfig>[] = [
    {
      key: 'description',
      header: 'Bill item',
      cell: (c) => (
        <div className="flex flex-col">
          <span className="font-medium">{c.description}</span>
          <span className="text-xs text-muted-foreground">
            {complexName(c.housingComplexId)} · {c.buildingType ?? 'All building types'}
          </span>
        </div>
      ),
    },
    { key: 'basis', header: 'Basis', cell: (c) => basisLabel(c.calculationBasis) },
    {
      key: 'rate',
      header: 'Rate',
      align: 'right',
      cell: (c) => (
        <span>
          ₹{formatNumber(c.rate, 4)} <span className="text-xs text-muted-foreground">/ {c.rateUnit}</span>
        </span>
      ),
    },
    { key: 'gst', header: 'GST', cell: (c) => (c.taxable ? 'Taxable' : <span className="text-muted-foreground">Exempt</span>) },
    {
      key: 'validity',
      header: 'Validity',
      cell: (c) => (
        <div className="flex items-center gap-2">
          <Badge tone={isActiveConfig(c) ? 'success' : 'neutral'}>{isActiveConfig(c) ? 'Active' : c.validFrom > today ? 'Upcoming' : 'Expired'}</Badge>
          <span className="text-xs text-muted-foreground tabular">
            {formatDate(c.validFrom)} – {c.validUntil ? formatDate(c.validUntil) : 'open'}
          </span>
        </div>
      ),
    },
    { key: 'order', header: 'Order', align: 'right', cell: (c) => <span className="text-subtle">{c.displayOrder ?? 0}</span> },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (c) => (
        <RowActions
          label={`Actions for ${c.description}`}
          actions={[
            { label: 'Edit bill item', icon: Pencil, onSelect: () => openForm(c) },
            { label: 'Delete bill item', icon: Trash, destructive: true, onSelect: () => setDeleting(c) },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Bill items"
        description="The charges that make up a bill: what is charged, how it is calculated, who it applies to and when."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus /> Add bill item
          </Button>
        }
      />
      <Section flush>
        <Toolbar>
          <SearchInput value={query} onChange={setQuery} placeholder="Search bill items" />
          <span className="text-[13px] text-muted-foreground sm:ml-auto">Lower order numbers print first on the bill</span>
        </Toolbar>
        <DataTable
          caption="Bill items"
          columns={columns}
          rows={rows}
          getRowId={(c) => c.id}
          loading={configs.isLoading}
          error={configs.error}
          onRetry={configs.refetch}
          empty={{ icon: FileText, title: 'No bill items yet', description: 'Add at least one item before generating bills.' }}
        />
      </Section>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Edit bill item' : 'Add bill item'}
        form={form}
        onSubmit={onSubmit}
        submitLabel={editing ? 'Save changes' : 'Add bill item'}
        pending={create.isPending || update.isPending}
        size="lg"
      >
        <TextField<Values> name="description" label="Description" required placeholder="Maintenance charge (flats)" />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField<Values>
            name="housingComplexId"
            label="Applies to complex"
            emptyOption="All complexes"
            options={(complexes.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
          />
          <SelectField<Values> name="buildingType" label="Applies to building type" emptyOption="All building types" options={BUILDING_TYPES.map((t) => ({ value: t, label: t }))} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <SelectField<Values>
            name="calculationBasis"
            label="Calculation basis"
            required
            options={CALCULATION_BASES.map((b) => ({ value: b.value, label: b.label }))}
          />
          <TextField<Values> name="rate" label="Rate (₹)" required inputMode="decimal" placeholder="2.5000" />
          <SelectField<Values> name="rateUnit" label="Per" required options={RATE_UNITS.map((u) => ({ value: u, label: u }))} />
        </div>
        <SwitchField<Values> name="taxable" label="GST applies" description="Taxable items attract CGST and SGST at the rate in billing settings" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField<Values> name="validFrom" label="Valid from" type="date" required />
          <TextField<Values> name="validUntil" label="Valid until" type="date" description="Leave empty to keep it active" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField<Values> name="displayOrder" label="Display order" step={1} min={0} />
          <TextField<Values> name="sacCode" label="SAC code" placeholder="995419" />
        </div>
      </FormDialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete “${deleting?.description ?? ''}”?`}
        description="Items already used on generated bills cannot be deleted; set a valid-until date instead."
        confirmLabel="Delete bill item"
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
      />
    </>
  );
}
