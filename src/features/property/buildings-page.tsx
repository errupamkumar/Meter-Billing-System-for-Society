'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building as BuildingIcon, Pencil, Plus, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NumberField, SelectField, TextField } from '@/components/ui/form';
import { DataTable, matchesQuery, SearchInput, Toolbar, type Column } from '@/components/shared/data-table';
import { ConfirmDialog, FormDialog } from '@/components/shared/dialogs';
import { PageHeader, Section } from '@/components/shared/page';
import { RowActions } from '@/components/shared/row-actions';
import { formatNumber } from '@/lib/format';
import type { Building } from '@/types/api';
import { BUILDING_TYPES, buildingsApi, useBuildings, useComplexLookup, useEntityMutations } from './api';

const schema = z.object({
  name: z.string().trim().min(2, 'Building name must be at least 2 characters'),
  type: z.string().nullable().optional(),
  housingComplexId: z.string({ error: 'Select the housing complex' }).min(1, 'Select the housing complex'),
  meterCapacityWatts: z.number().int('Use whole watts').positive('Meter capacity must be a positive number').nullable().optional(),
});
type Values = z.infer<typeof schema>;

export function BuildingsPage() {
  const buildings = useBuildings();
  const complexes = useComplexLookup();
  const [query, setQuery] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Building | null>(null);
  const [deleting, setDeleting] = React.useState<Building | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema) });
  const { create, update, remove } = useEntityMutations(buildingsApi, 'Building', () => setOpen(false));

  const openForm = (b: Building | null) => {
    setEditing(b);
    form.reset({
      name: b?.name ?? '',
      type: b?.type ?? null,
      housingComplexId: b?.housingComplexId ?? '',
      meterCapacityWatts: b?.meterCapacityWatts ?? null,
    });
    setOpen(true);
  };

  const onSubmit = (v: Values) => {
    const body = { name: v.name, type: v.type || null, housingComplexId: v.housingComplexId, meterCapacityWatts: v.meterCapacityWatts || null };
    if (editing) update.mutate({ id: editing.id, body: { ...body, id: editing.id } });
    else create.mutate(body);
  };

  const rows = (buildings.data ?? []).filter((b) => matchesQuery(query, b.name, b.housingComplexName, b.type));
  const columns: Column<Building>[] = [
    { key: 'name', header: 'Building', cell: (b) => <span className="font-medium">{b.name}</span> },
    { key: 'complex', header: 'Housing complex', cell: (b) => b.housingComplexName || <span className="text-muted-foreground">Unknown complex</span> },
    { key: 'type', header: 'Type', cell: (b) => b.type || <span className="text-muted-foreground">—</span> },
    {
      key: 'capacity',
      header: 'Meter capacity',
      align: 'right',
      cell: (b) => (b.meterCapacityWatts ? `${formatNumber(b.meterCapacityWatts, 0)} W` : <span className="text-muted-foreground">—</span>),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (b) => (
        <RowActions
          label={`Actions for ${b.name}`}
          actions={[
            { label: 'Edit details', icon: Pencil, onSelect: () => openForm(b) },
            { label: 'Delete building', icon: Trash, destructive: true, onSelect: () => setDeleting(b) },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Buildings"
        description="Blocks and towers within each complex. Meter capacity weights each building’s share of common electricity."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus /> Add building
          </Button>
        }
      />
      <Section flush>
        <Toolbar>
          <SearchInput value={query} onChange={setQuery} placeholder="Search by name, complex or type" />
        </Toolbar>
        <DataTable
          caption="Buildings"
          columns={columns}
          rows={rows}
          getRowId={(b) => b.id}
          loading={buildings.isLoading}
          error={buildings.error}
          onRetry={buildings.refetch}
          empty={{ icon: BuildingIcon, title: query ? 'No buildings match your search' : 'No buildings yet' }}
        />
      </Section>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Edit building' : 'Add building'}
        form={form}
        onSubmit={onSubmit}
        submitLabel={editing ? 'Save changes' : 'Add building'}
        pending={create.isPending || update.isPending}
      >
        <TextField<Values> name="name" label="Building name" required placeholder="Tower A" />
        <SelectField<Values>
          name="housingComplexId"
          label="Housing complex"
          required
          placeholder={complexes.isLoading ? 'Loading complexes' : 'Select a complex'}
          options={(complexes.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField<Values> name="type" label="Building type" emptyOption="Not specified" options={BUILDING_TYPES.map((t) => ({ value: t, label: t }))} />
          <NumberField<Values> name="meterCapacityWatts" label="Meter capacity (W)" placeholder="2000" step={1} min={1} />
        </div>
      </FormDialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'building'}?`}
        description="This permanently deletes the building. Its units and meters may be affected or orphaned."
        confirmLabel="Delete building"
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </>
  );
}
