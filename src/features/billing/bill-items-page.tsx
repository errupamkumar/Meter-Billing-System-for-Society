'use client';

import * as React from 'react';
import { useForm, useWatch } from 'react-hook-form';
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
  APPLICABILITY,
  applicabilityLabel,
  basisLabel,
  billingApi,
  BUILDING_TYPES,
  CALCULATION_BASES,
  configDeleteMessage,
  RATE_PERIODS,
  ratePeriodLabel,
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
    calculationBasis: z.enum(['AREA', 'FIXED_AMOUNT', 'USAGE', 'COMPLEX_WEIGHTED_CAPACITY', 'PERCENT_OF_HEAD', 'OTHER']),
    ratePeriod: z.enum(['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'ANNUAL']),
    applicability: z.enum(['ALL', 'OWNER_OCCUPIED', 'TENANT_OCCUPIED']),
    baseConfigId: z.string().nullable().optional(),
    taxable: z.boolean(),
    validFrom: z.string().min(1, 'Valid-from date is required'),
    validUntil: z.string().nullable().optional(),
    displayOrder: z.number().int('Use a whole number').min(0, 'Use 0 or more').nullable().optional(),
    sacCode: z.string().nullable().optional(),
  })
  .refine((d) => !d.validUntil || d.validUntil >= d.validFrom, { message: 'Valid-until cannot be before valid-from', path: ['validUntil'] })
  .refine((d) => d.calculationBasis !== 'PERCENT_OF_HEAD' || !!d.baseConfigId, { message: 'Choose the head this is a percentage of', path: ['baseConfigId'] })
  .refine((d) => d.calculationBasis !== 'PERCENT_OF_HEAD' || Number(d.rate) <= 100, { message: 'Enter a percentage between 0 and 100', path: ['rate'] });
type Values = z.infer<typeof schema>;

/**
 * Charge heads (sinking fund, repair fund, service charges, parking, non-occupancy, electricity…):
 * what each unit is charged and how. Everything a society's bill needs is set here, not in code.
 */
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
      notify.success('Charge head deleted');
      setDeleting(null);
    },
    onError: (err) => notify.error('Could not delete the charge head', configDeleteMessage(err, getErrorMessage(err))),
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
      ratePeriod: c?.ratePeriod ?? 'MONTHLY',
      applicability: c?.applicability ?? 'ALL',
      baseConfigId: c?.baseConfigId ?? null,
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
      ratePeriod: v.ratePeriod,
      applicability: v.applicability,
      baseConfigId: v.calculationBasis === 'PERCENT_OF_HEAD' ? v.baseConfigId || null : null,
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

  const headName = (id?: string | null) => configs.data?.find((c) => c.id === id)?.description ?? 'another head';
  const basis = useWatch({ control: form.control, name: 'calculationBasis' });
  const applicability = useWatch({ control: form.control, name: 'applicability' });
  const isPercent = basis === 'PERCENT_OF_HEAD';
  const baseOptions = (configs.data ?? [])
    .filter((c) => c.id !== editing?.id && c.calculationBasis !== 'PERCENT_OF_HEAD')
    .map((c) => ({ value: c.id, label: c.description }));

  const columns: Column<BillItemConfig>[] = [
    {
      key: 'description',
      header: 'Charge head',
      cell: (c) => (
        <div className="flex flex-col">
          <span className="font-medium">{c.description}</span>
          <span className="text-xs text-muted-foreground">
            {complexName(c.housingComplexId)} · {c.buildingType ?? 'All building types'}
            {c.applicability && c.applicability !== 'ALL' ? ` · ${applicabilityLabel(c.applicability)}` : ''}
          </span>
        </div>
      ),
    },
    { key: 'basis', header: 'Basis', cell: (c) => basisLabel(c.calculationBasis) },
    {
      key: 'rate',
      header: 'Rate',
      align: 'right',
      cell: (c) =>
        c.calculationBasis === 'PERCENT_OF_HEAD' ? (
          <span>
            {formatNumber(c.rate, 2)}% <span className="text-xs text-muted-foreground">of {headName(c.baseConfigId)}</span>
          </span>
        ) : (
          <span>
            ₹{formatNumber(c.rate, 4)}{' '}
            <span className="text-xs text-muted-foreground">
              / {c.rateUnit} {c.ratePeriod && c.ratePeriod !== 'MONTHLY' ? ratePeriodLabel(c.ratePeriod) : ''}
            </span>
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
            { label: 'Edit charge head', icon: Pencil, onSelect: () => openForm(c) },
            { label: 'Delete charge head', icon: Trash, destructive: true, onSelect: () => setDeleting(c) },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Charge heads"
        description="The charges that make up a maintenance bill: what is charged, how it is calculated, which units pay it and from when."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus /> Add charge head
          </Button>
        }
      />
      <Section flush>
        <Toolbar>
          <SearchInput value={query} onChange={setQuery} placeholder="Search charge heads" />
          <span className="text-[13px] text-muted-foreground sm:ml-auto">Lower order numbers print first on the bill</span>
        </Toolbar>
        <DataTable
          caption="Charge heads"
          columns={columns}
          rows={rows}
          getRowId={(c) => c.id}
          loading={configs.isLoading}
          error={configs.error}
          onRetry={configs.refetch}
          empty={{ icon: FileText, title: 'No charge heads yet', description: 'Add at least one charge head before generating bills.' }}
        />
      </Section>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Edit charge head' : 'Add charge head'}
        form={form}
        onSubmit={onSubmit}
        submitLabel={editing ? 'Save changes' : 'Add charge head'}
        pending={create.isPending || update.isPending}
        size="lg"
      >
        <TextField<Values> name="description" label="Name on the bill" required placeholder="Sinking fund" />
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
            description={CALCULATION_BASES.find((b) => b.value === basis)?.hint}
            options={CALCULATION_BASES.map((b) => ({ value: b.value, label: b.label }))}
          />
          <TextField<Values> name="rate" label={isPercent ? 'Percentage (%)' : 'Rate (₹)'} required inputMode="decimal" placeholder={isPercent ? '10' : '2.5000'} />
          {isPercent ? (
            <SelectField<Values> name="baseConfigId" label="Of charge head" required options={baseOptions} />
          ) : (
            <SelectField<Values> name="rateUnit" label="Per" required options={RATE_UNITS.map((u) => ({ value: u, label: u }))} />
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {!isPercent && (
            <SelectField<Values>
              name="ratePeriod"
              label="Rate is stated"
              description="Annual or quarterly rates are billed monthly, pro rata (₹2.50 a year on 370 sq ft = ₹77 a month)"
              options={RATE_PERIODS.map((p) => ({ value: p.value, label: p.label }))}
            />
          )}
          <SelectField<Values>
            name="applicability"
            label="Units that pay it"
            description={APPLICABILITY.find((a) => a.value === applicability)?.hint || 'Exceptions per unit are set under Unit charges'}
            options={APPLICABILITY.map((a) => ({ value: a.value, label: a.label }))}
          />
        </div>
        <SwitchField<Values>
          name="taxable"
          label="GST applies"
          description="Taxable heads attract CGST and SGST at the rate in Bill format and rules, when the society is registered for GST"
        />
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
        description="Heads already used on generated bills cannot be deleted; set a valid-until date instead."
        confirmLabel="Delete charge head"
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
      />
    </>
  );
}
