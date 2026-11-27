'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { House, Pencil, Plus, Trash, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, SelectField, TextField } from '@/components/ui/form';
import { Badge, Separator } from '@/components/ui/primitives';
import { DataTable, matchesQuery, SearchInput, Toolbar, type Column } from '@/components/shared/data-table';
import { ConfirmDialog, FormDialog } from '@/components/shared/dialogs';
import { PageHeader, Section } from '@/components/shared/page';
import { RowActions } from '@/components/shared/row-actions';
import { formatNumber, humanize } from '@/lib/format';
import { keys, useAppMutation } from '@/lib/query';
import type { RelationshipType, Unit } from '@/types/api';
import { useUsersByRole } from '@/features/people/api';
import { RELATIONSHIPS, unitsApi, useBuildingLookup, useEntityMutations, useUnits } from './api';

const unitSchema = z.object({
  number: z.string().trim().min(1, 'Unit number is required'),
  buildingId: z.string({ error: 'Select the building' }).min(1, 'Select the building'),
  areaSqFt: z
    .string()
    .trim()
    .refine((v) => /^\d+(\.\d{1,2})?$/.test(v) && Number.parseFloat(v) > 0, 'Area must be a positive number, e.g. 1200 or 1200.50'),
});
type UnitValues = z.infer<typeof unitSchema>;

const residentSchema = z.object({
  userId: z.string().min(1, 'Select a resident'),
  relationshipType: z.enum(['OWNER', 'TENANT', 'FAMILY_MEMBER', 'RESIDENT']),
});
type ResidentValues = z.infer<typeof residentSchema>;

function ManageResidentsDialog({ unit, onClose }: { unit: Unit | null; onClose: () => void }) {
  const residents = useUsersByRole(['RESIDENT'], !!unit);
  const form = useForm<ResidentValues>({ resolver: zodResolver(residentSchema), defaultValues: { userId: '', relationshipType: 'RESIDENT' } });
  const invalidate = [keys.units.all, keys.units.lookup, keys.residents.all];
  const add = useAppMutation<void, { unitId: string; userId: string; relationshipType: RelationshipType }>({
    mutationFn: unitsApi.addResident,
    success: `Resident added to unit ${unit?.number ?? ''}`,
    error: 'Could not add the resident',
    invalidate,
    onSuccess: () => form.reset({ userId: '', relationshipType: 'RESIDENT' }),
  });
  const removeResident = useAppMutation<void, { unitId: string; userId: string }>({
    mutationFn: unitsApi.removeResident,
    success: `Resident removed from unit ${unit?.number ?? ''}`,
    error: 'Could not remove the resident',
    invalidate,
  });
  const current = unit?.residents ?? [];
  const assignable = (residents.data ?? []).filter((u) => !current.some((r) => r.userId === u.id));

  return (
    <Dialog open={!!unit} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Residents of unit {unit?.number}</DialogTitle>
          <DialogDescription>
            {unit?.buildingName} · {unit?.complexName}. Billing posts each bill to the unit’s owner.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-5 pb-5">
          <div>
            <p className="mb-2 text-xs text-muted-foreground">Current residents</p>
            {current.length === 0 ? (
              <p className="text-[13px] text-subtle">Nobody is assigned to this unit yet.</p>
            ) : (
              <ul className="flex flex-col divide-y rounded-md border">
                {current.map((r) => (
                  <li key={r.userId} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="text-sm">
                      {r.name ?? r.userId}
                      <span className="ml-2 text-xs text-muted-foreground">{humanize(r.relationshipType)}</span>
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${r.name ?? 'resident'}`}
                      loading={removeResident.isPending && removeResident.variables?.userId === r.userId}
                      onClick={() => unit && removeResident.mutate({ unitId: unit.id, userId: r.userId })}
                    >
                      <X strokeWidth={1.5} />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Separator />
          <Form {...form}>
            <form
              className="flex flex-col gap-4"
              onSubmit={form.handleSubmit((v) => unit && add.mutate({ unitId: unit.id, ...v }))}
              noValidate
            >
              <p className="text-xs text-muted-foreground">Add a resident</p>
              <SelectField<ResidentValues>
                name="userId"
                label="Resident account"
                placeholder={residents.isLoading ? 'Loading residents' : assignable.length ? 'Select a resident' : 'No unassigned resident accounts'}
                options={assignable.map((u) => ({ value: u.id, label: `${u.name} · ${u.email}` }))}
              />
              <SelectField<ResidentValues> name="relationshipType" label="Relationship to unit" options={RELATIONSHIPS} />
              <Button type="submit" variant="secondary" loading={add.isPending} className="self-start">
                <Plus /> Add to unit
              </Button>
            </form>
          </Form>
        </DialogBody>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function UnitsPage() {
  const units = useUnits();
  const buildings = useBuildingLookup();
  const [query, setQuery] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Unit | null>(null);
  const [deleting, setDeleting] = React.useState<Unit | null>(null);
  const [residentsFor, setResidentsFor] = React.useState<string | null>(null);
  const form = useForm<UnitValues>({ resolver: zodResolver(unitSchema) });
  const { create, update, remove } = useEntityMutations(unitsApi, 'Unit', () => setOpen(false));

  // Read the unit from the live list so the residents dialog reflects changes immediately.
  const residentsUnit = units.data?.find((u) => u.id === residentsFor) ?? null;

  const openForm = (u: Unit | null) => {
    setEditing(u);
    form.reset({ number: u?.number ?? '', buildingId: u?.buildingId ?? '', areaSqFt: u ? String(u.areaSqFt ?? '') : '' });
    setOpen(true);
  };

  const onSubmit = (v: UnitValues) => {
    if (editing) update.mutate({ id: editing.id, body: { ...v, id: editing.id } });
    else create.mutate(v);
  };

  const rows = (units.data ?? []).filter((u) =>
    matchesQuery(query, u.number, u.buildingName, u.complexName, ...(u.residents ?? []).map((r) => r.name)),
  );
  const columns: Column<Unit>[] = [
    { key: 'number', header: 'Unit', cell: (u) => <span className="font-medium">{u.number}</span> },
    { key: 'building', header: 'Building', cell: (u) => u.buildingName || '—' },
    { key: 'complex', header: 'Complex', cell: (u) => <span className="text-subtle">{u.complexName || '—'}</span> },
    { key: 'area', header: 'Area (sq.ft.)', align: 'right', cell: (u) => formatNumber(u.areaSqFt) },
    {
      key: 'residents',
      header: 'Residents',
      cell: (u) =>
        u.residents && u.residents.length > 0 ? (
          <div className="flex flex-col gap-0.5 text-[13px]">
            {u.residents.map((r) => (
              <span key={r.userId}>
                {r.name}
                <span className="ml-1.5 text-xs text-muted-foreground">{humanize(r.relationshipType)}</span>
              </span>
            ))}
          </div>
        ) : (
          <Badge tone="neutral">Vacant</Badge>
        ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (u) => (
        <RowActions
          label={`Actions for unit ${u.number}`}
          actions={[
            { label: 'Manage residents', icon: Users, onSelect: () => setResidentsFor(u.id) },
            { label: 'Edit details', icon: Pencil, onSelect: () => openForm(u) },
            { label: 'Delete unit', icon: Trash, destructive: true, onSelect: () => setDeleting(u) },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Units"
        description="Flats, villas and wings. Area drives area-based charges; residents determine who is billed."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus /> Add unit
          </Button>
        }
      />
      <Section flush>
        <Toolbar>
          <SearchInput value={query} onChange={setQuery} placeholder="Search by unit, building or resident" />
        </Toolbar>
        <DataTable
          caption="Units"
          columns={columns}
          rows={rows}
          getRowId={(u) => u.id}
          loading={units.isLoading}
          error={units.error}
          onRetry={units.refetch}
          empty={{ icon: House, title: query ? 'No units match your search' : 'No units yet' }}
        />
      </Section>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? `Edit unit ${editing.number}` : 'Add unit'}
        form={form}
        onSubmit={onSubmit}
        submitLabel={editing ? 'Save changes' : 'Add unit'}
        pending={create.isPending || update.isPending}
      >
        <TextField<UnitValues> name="number" label="Unit number" required placeholder="A-101" />
        <SelectField<UnitValues>
          name="buildingId"
          label="Building"
          required
          placeholder={buildings.isLoading ? 'Loading buildings' : 'Select a building'}
          options={(buildings.data ?? []).map((b) => ({ value: b.id, label: b.type ? `${b.name} (${b.type})` : b.name }))}
        />
        <TextField<UnitValues>
          name="areaSqFt"
          label="Area (sq.ft.)"
          required
          inputMode="decimal"
          placeholder="1250.00"
          description="Used for area-based maintenance charges"
        />
      </FormDialog>

      <ManageResidentsDialog unit={residentsUnit} onClose={() => setResidentsFor(null)} />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete unit ${deleting?.number ?? ''}?`}
        description="This permanently deletes the unit. Its meters and resident assignments may be affected or orphaned."
        confirmLabel="Delete unit"
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </>
  );
}
