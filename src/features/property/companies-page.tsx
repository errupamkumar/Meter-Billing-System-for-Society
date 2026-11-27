'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Landmark, Pencil, Plus, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/form';
import { DataTable, matchesQuery, SearchInput, Toolbar, type Column } from '@/components/shared/data-table';
import { ConfirmDialog, FormDialog } from '@/components/shared/dialogs';
import { IdTag, PageHeader, Section } from '@/components/shared/page';
import { RowActions } from '@/components/shared/row-actions';
import type { Company } from '@/types/api';
import { companiesApi, useCompanies, useEntityMutations } from './api';

const schema = z.object({
  name: z.string().trim().min(3, 'Name must be at least 3 characters'),
  regnNo: z.string().optional(),
  address: z.string().optional(),
  pan: z.string().optional(),
  gstin: z.string().optional(),
  sac: z.string().optional(),
  logoUrl: z.string().optional(),
});
type Values = z.infer<typeof schema>;
const empty: Values = { name: '', regnNo: '', address: '', pan: '', gstin: '', sac: '', logoUrl: '' };

export function CompaniesPage() {
  const { data, isLoading, error, refetch } = useCompanies();
  const [query, setQuery] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Company | null>(null);
  const [deleting, setDeleting] = React.useState<Company | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: empty });
  const { create, update, remove } = useEntityMutations(companiesApi, 'Company', () => setOpen(false));

  const openForm = (c: Company | null) => {
    setEditing(c);
    form.reset(c ? { name: c.name, regnNo: c.regnNo ?? '', address: c.address ?? '', pan: c.pan ?? '', gstin: c.gstin ?? '', sac: c.sac ?? '', logoUrl: c.logoUrl ?? '' } : empty);
    setOpen(true);
  };

  const onSubmit = (v: Values) => {
    if (editing) update.mutate({ id: editing.id, body: { ...v, id: editing.id } });
    else create.mutate(v);
  };

  const rows = (data ?? []).filter((c) => matchesQuery(query, c.name, c.gstin, c.address));
  const columns: Column<Company>[] = [
    { key: 'name', header: 'Company', cell: (c) => <span className="font-medium">{c.name}</span> },
    { key: 'address', header: 'Registered address', cell: (c) => <span className="text-subtle">{c.address || '—'}</span> },
    { key: 'gstin', header: 'GSTIN', cell: (c) => (c.gstin ? <IdTag>{c.gstin}</IdTag> : '—') },
    { key: 'pan', header: 'PAN', cell: (c) => (c.pan ? <IdTag>{c.pan}</IdTag> : '—') },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (c) => (
        <RowActions
          label={`Actions for ${c.name}`}
          actions={[
            { label: 'Edit details', icon: Pencil, onSelect: () => openForm(c) },
            { label: 'Delete company', icon: Trash, destructive: true, onSelect: () => setDeleting(c) },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Companies"
        description="Legal and billing entities that issue maintenance bills. Their GSTIN, PAN and SAC appear on every invoice."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus /> Add company
          </Button>
        }
      />
      <Section flush>
        <Toolbar>
          <SearchInput value={query} onChange={setQuery} placeholder="Search by name, GSTIN or address" />
        </Toolbar>
        <DataTable
          caption="Companies"
          columns={columns}
          rows={rows}
          getRowId={(c) => c.id}
          loading={isLoading}
          error={error}
          onRetry={refetch}
          empty={{
            icon: Landmark,
            title: query ? 'No companies match your search' : 'No companies yet',
            description: query ? 'Try a different name or GSTIN.' : 'Add the company that issues your society’s bills.',
          }}
        />
      </Section>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Edit company' : 'Add company'}
        description={editing ? <IdTag>{editing.id}</IdTag> : 'Details printed on maintenance bills.'}
        form={form}
        onSubmit={onSubmit}
        submitLabel={editing ? 'Save changes' : 'Add company'}
        pending={create.isPending || update.isPending}
        size="lg"
      >
        <TextField<Values> name="name" label="Company name" required placeholder="Ashiana Maintenance Services Pvt Ltd" />
        <TextField<Values> name="address" label="Registered address" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField<Values> name="regnNo" label="Registration number" />
          <TextField<Values> name="gstin" label="GSTIN" placeholder="20AAACA1234F1Z5" />
          <TextField<Values> name="pan" label="PAN" placeholder="AAACA1234F" />
          <TextField<Values> name="sac" label="SAC" placeholder="995419" />
        </div>
        <TextField<Values> name="logoUrl" label="Logo URL" placeholder="https://" />
      </FormDialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'company'}?`}
        description="This permanently deletes the company record. Complexes, buildings and bills that reference it may be affected."
        confirmLabel="Delete company"
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </>
  );
}
