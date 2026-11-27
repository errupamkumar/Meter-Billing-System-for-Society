'use client';

import * as React from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Gauge, Pencil, Plus, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SelectField, TextField } from '@/components/ui/form';
import { Badge } from '@/components/ui/primitives';
import { DataTable, matchesQuery, SearchInput, Toolbar, type Column } from '@/components/shared/data-table';
import { ConfirmDialog, FormDialog } from '@/components/shared/dialogs';
import { IdTag, PageHeader, Section } from '@/components/shared/page';
import { RowActions } from '@/components/shared/row-actions';
import { formatDate, formatNumber, humanize } from '@/lib/format';
import type { Meter } from '@/types/api';
import { useBuildingLookup, useComplexLookup, useUnitLookup } from '@/features/property/api';
import { METER_TYPES, meterOwnerLabel, meterTypeLabel, UTILITY_TYPES, useMeterMutations, useMeters } from './api';

const schema = z
  .object({
    id: z.string().trim().min(1, 'Meter ID (serial number) is required'),
    type: z.enum(['UNIT', 'BUILDING_COMMON', 'COMPLEX_COMMON'], { error: 'Select the meter type' }),
    utilityType: z.enum(['ELECTRICITY', 'WATER', 'GAS', 'BTU', 'OTHER']),
    locationDescription: z.string().trim().min(3, 'Location description must be at least 3 characters'),
    unitId: z.string().nullable().optional(),
    buildingId: z.string().nullable().optional(),
    complexId: z.string().nullable().optional(),
  })
  .superRefine((d, ctx) => {
    if (d.type === 'UNIT' && !d.unitId) ctx.addIssue({ code: 'custom', path: ['unitId'], message: 'Select the unit this meter serves' });
    if (d.type === 'BUILDING_COMMON' && !d.buildingId) ctx.addIssue({ code: 'custom', path: ['buildingId'], message: 'Select the building' });
    if (d.type === 'COMPLEX_COMMON' && !d.complexId) ctx.addIssue({ code: 'custom', path: ['complexId'], message: 'Select the complex' });
  });
type Values = z.infer<typeof schema>;

export function MetersPage() {
  const meters = useMeters();
  const units = useUnitLookup();
  const buildings = useBuildingLookup();
  const complexes = useComplexLookup();
  const [query, setQuery] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Meter | null>(null);
  const [deleting, setDeleting] = React.useState<Meter | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema) });
  const type = useWatch({ control: form.control, name: 'type' });
  const { create, update, remove } = useMeterMutations(() => setOpen(false));

  const openForm = (m: Meter | null) => {
    setEditing(m);
    form.reset({
      id: m?.id ?? '',
      type: m?.type ?? (undefined as unknown as Values['type']),
      utilityType: m?.utilityType ?? 'ELECTRICITY',
      locationDescription: m?.locationDescription ?? '',
      unitId: m?.type === 'UNIT' ? m.ownerId : null,
      buildingId: m?.type === 'BUILDING_COMMON' ? m.ownerId : null,
      complexId: m?.type === 'COMPLEX_COMMON' ? m.ownerId : null,
    });
    setOpen(true);
  };

  const onSubmit = (v: Values) => {
    const body = {
      type: v.type,
      utilityType: v.utilityType,
      locationDescription: v.locationDescription,
      unitId: v.type === 'UNIT' ? v.unitId ?? undefined : undefined,
      buildingId: v.type === 'BUILDING_COMMON' ? v.buildingId ?? undefined : undefined,
      complexId: v.type === 'COMPLEX_COMMON' ? v.complexId ?? undefined : undefined,
    };
    if (editing) update.mutate({ id: editing.id, body });
    else create.mutate({ id: v.id, ...body });
  };

  const rows = (meters.data ?? []).filter((m) =>
    matchesQuery(query, m.id, m.locationDescription, m.ownerId, m.unitNumber, m.buildingName, m.complexName),
  );
  const columns: Column<Meter>[] = [
    { key: 'id', header: 'Meter ID', cell: (m) => <IdTag>{m.id}</IdTag> },
    {
      key: 'location',
      header: 'Location',
      cell: (m) => (
        <div className="flex flex-col">
          <span>{m.locationDescription}</span>
          <span className="text-xs text-muted-foreground">{meterOwnerLabel(m)}</span>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      cell: (m) => (
        <Badge tone={m.type === 'UNIT' ? 'neutral' : 'info'} dot={m.type !== 'UNIT'}>
          {meterTypeLabel(m.type)}
        </Badge>
      ),
    },
    { key: 'utility', header: 'Utility', cell: (m) => <span className="text-subtle">{humanize(m.utilityType ?? 'ELECTRICITY')}</span> },
    { key: 'last', header: 'Last reading', align: 'right', cell: (m) => formatNumber(m.lastReading) },
    { key: 'date', header: 'Read on', cell: (m) => <span className="text-subtle">{formatDate(m.lastReadingDate)}</span> },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (m) => (
        <RowActions
          label={`Actions for meter ${m.id}`}
          actions={[
            { label: 'Edit details', icon: Pencil, onSelect: () => openForm(m) },
            { label: 'Delete meter', icon: Trash, destructive: true, onSelect: () => setDeleting(m) },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Meters"
        description="Unit meters bill residents for their own usage. Building and complex common meters capture shared consumption."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus /> Add meter
          </Button>
        }
      />
      <Section flush>
        <Toolbar>
          <SearchInput value={query} onChange={setQuery} placeholder="Search by meter ID, location or unit" />
          <span className="text-[13px] text-muted-foreground sm:ml-auto tabular">{rows.length} meters</span>
        </Toolbar>
        <DataTable
          caption="Meters"
          columns={columns}
          rows={rows}
          getRowId={(m) => m.id}
          loading={meters.isLoading}
          error={meters.error}
          onRetry={meters.refetch}
          empty={{ icon: Gauge, title: query ? 'No meters match your search' : 'No meters yet' }}
        />
      </Section>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? `Edit meter ${editing.id}` : 'Add meter'}
        form={form}
        onSubmit={onSubmit}
        submitLabel={editing ? 'Save changes' : 'Add meter'}
        pending={create.isPending || update.isPending}
      >
        <TextField<Values>
          name="id"
          label="Meter ID (serial number)"
          required
          placeholder="SN-123456"
          disabled={!!editing}
          description={editing ? 'The serial number cannot be changed' : 'Printed on the meter; it becomes the meter’s permanent ID'}
        />
        <TextField<Values> name="locationDescription" label="Location" required placeholder="Unit A-101 main meter" />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField<Values> name="type" label="Meter type" required options={METER_TYPES} />
          <SelectField<Values> name="utilityType" label="Utility" options={UTILITY_TYPES} />
        </div>
        {type === 'UNIT' && (
          <SelectField<Values>
            name="unitId"
            label="Unit"
            required
            placeholder={units.isLoading ? 'Loading units' : 'Select a unit'}
            options={(units.data ?? []).map((u) => ({ value: u.id, label: u.residentName ? `${u.number} · ${u.residentName}` : u.number }))}
          />
        )}
        {type === 'BUILDING_COMMON' && (
          <SelectField<Values>
            name="buildingId"
            label="Building"
            required
            options={(buildings.data ?? []).map((b) => ({ value: b.id, label: b.type ? `${b.name} (${b.type})` : b.name }))}
          />
        )}
        {type === 'COMPLEX_COMMON' && (
          <SelectField<Values> name="complexId" label="Complex" required options={(complexes.data ?? []).map((c) => ({ value: c.id, label: c.name }))} />
        )}
      </FormDialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete meter ${deleting?.id ?? ''}?`}
        description="This permanently deletes the meter. Its reading history is affected."
        confirmLabel="Delete meter"
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </>
  );
}
