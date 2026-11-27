'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BuildingComplex, Pencil, Plus, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SelectField, TextField } from '@/components/ui/form';
import { DataTable, matchesQuery, SearchInput, Toolbar, type Column } from '@/components/shared/data-table';
import { ConfirmDialog, FormDialog } from '@/components/shared/dialogs';
import { PageHeader, Section } from '@/components/shared/page';
import { RowActions } from '@/components/shared/row-actions';
import type { Complex } from '@/types/api';
import { complexesApi, useCompanies, useComplexes, useEntityMutations } from './api';

const schema = z.object({
  name: z.string().trim().min(3, 'Complex name must be at least 3 characters'),
  address: z.string().trim().min(5, 'Address is required'),
  state: z.string().optional(),
  stateCode: z.string().optional(),
  realEstateCompanyId: z.string({ error: 'Select the company' }).min(1, 'Select the company'),
});
type Values = z.infer<typeof schema>;

export function ComplexesPage() {
  const complexes = useComplexes();
  const companies = useCompanies();
  const [query, setQuery] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Complex | null>(null);
  const [deleting, setDeleting] = React.useState<Complex | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema) });
  const { create, update, remove } = useEntityMutations(complexesApi, 'Complex', () => setOpen(false));

  const companyName = React.useCallback((id?: string | null) => companies.data?.find((c) => c.id === id)?.name, [companies.data]);

  const openForm = (c: Complex | null) => {
    setEditing(c);
    form.reset({
      name: c?.name ?? '',
      address: c?.address ?? '',
      state: c?.state ?? '',
      stateCode: c?.stateCode ?? '',
      realEstateCompanyId: c?.realEstateCompanyId ?? '',
    });
    setOpen(true);
  };

  const onSubmit = (v: Values) => {
    const body = { name: v.name, address: v.address, state: v.state || undefined, stateCode: v.stateCode || undefined, realEstateCompanyId: v.realEstateCompanyId };
    if (editing) update.mutate({ id: editing.id, body: { ...body, id: editing.id } });
    else create.mutate(body);
  };

  const rows = (complexes.data ?? []).filter((c) => matchesQuery(query, c.name, c.address, companyName(c.realEstateCompanyId)));
  const columns: Column<Complex>[] = [
    { key: 'name', header: 'Complex', cell: (c) => <span className="font-medium">{c.name}</span> },
    { key: 'address', header: 'Address', cell: (c) => <span className="text-subtle">{c.address || '—'}</span> },
    { key: 'state', header: 'State', cell: (c) => (c.state ? `${c.state}${c.stateCode ? ` (${c.stateCode})` : ''}` : '—') },
    { key: 'company', header: 'Company', cell: (c) => companyName(c.realEstateCompanyId) ?? <span className="text-muted-foreground">—</span> },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (c) => (
        <RowActions
          label={`Actions for ${c.name}`}
          actions={[
            { label: 'Edit details', icon: Pencil, onSelect: () => openForm(c) },
            { label: 'Delete complex', icon: Trash, destructive: true, onSelect: () => setDeleting(c) },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Housing complexes"
        description="Each complex is a society: its buildings, units, residents and bills are kept separate from other societies."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus /> Add complex
          </Button>
        }
      />
      <Section flush>
        <Toolbar>
          <SearchInput value={query} onChange={setQuery} placeholder="Search by name, company or address" />
        </Toolbar>
        <DataTable
          caption="Housing complexes"
          columns={columns}
          rows={rows}
          getRowId={(c) => c.id}
          loading={complexes.isLoading}
          error={complexes.error}
          onRetry={complexes.refetch}
          empty={{ icon: BuildingComplex, title: query ? 'No complexes match your search' : 'No complexes yet' }}
        />
      </Section>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Edit complex' : 'Add complex'}
        form={form}
        onSubmit={onSubmit}
        submitLabel={editing ? 'Save changes' : 'Add complex'}
        pending={create.isPending || update.isPending}
      >
        <TextField<Values> name="name" label="Complex name" required placeholder="Sunrise Apartments" />
        <TextField<Values> name="address" label="Address" required placeholder="NH 33, Dimna Road, Jamshedpur" />
        <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
          <TextField<Values> name="state" label="State" placeholder="Jharkhand" description="Printed on GST invoices" />
          <TextField<Values> name="stateCode" label="State code" placeholder="20" />
        </div>
        <SelectField<Values>
          name="realEstateCompanyId"
          label="Billing company"
          required
          placeholder={companies.isLoading ? 'Loading companies' : 'Select a company'}
          disabled={companies.isLoading}
          options={(companies.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
        />
      </FormDialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'complex'}?`}
        description="This permanently deletes the complex. Its buildings, units and meters may be affected or orphaned."
        confirmLabel="Delete complex"
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </>
  );
}
