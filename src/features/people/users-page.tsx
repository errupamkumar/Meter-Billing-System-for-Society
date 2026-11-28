'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, Pencil, Trash, UserPlus, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SelectField, TextField } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DataTable, matchesQuery, SearchInput, Toolbar, type Column } from '@/components/shared/data-table';
import { ConfirmDialog, FormDialog } from '@/components/shared/dialogs';
import { PageHeader, Section } from '@/components/shared/page';
import { RowActions } from '@/components/shared/row-actions';
import { ACCOUNT_STATUS, StatusBadge } from '@/components/shared/status';
import { humanize } from '@/lib/format';
import type { AccountRole, UserAccount } from '@/types/api';
import { ROLE_OPTIONS, useUserMutations, useUsers } from './api';

const schema = z
  .object({
    id: z.string().optional(),
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    email: z.string().trim().email('Enter a valid email address'),
    phone: z.string().optional(),
    role: z.enum(['ADMIN', 'STAFF', 'RESIDENT', 'ACCOUNTANT', 'BILLING_USER', 'VIEWER'], { error: 'Select a role' }),
    status: z.enum(['ACTIVE', 'INACTIVE']),
    password: z.string().optional(),
  })
  // Same rule as v1: a password is required (6+ characters) only when creating an account.
  .refine((d) => !!d.id || (d.password && d.password.length >= 6), {
    message: 'Password must be at least 6 characters',
    path: ['password'],
  });
type Values = z.infer<typeof schema>;

export function UsersPage() {
  const router = useRouter();
  const users = useUsers();
  const [query, setQuery] = React.useState('');
  const [role, setRole] = React.useState<'all' | AccountRole>('all');
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<UserAccount | null>(null);
  const [deleting, setDeleting] = React.useState<UserAccount | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema) });
  const { create, update, remove } = useUserMutations(() => setOpen(false));

  const openForm = (u: UserAccount | null) => {
    setEditing(u);
    form.reset({
      id: u?.id,
      name: u?.name ?? '',
      email: u?.email ?? '',
      phone: u?.phone ?? '',
      role: u?.role ?? (undefined as unknown as Values['role']),
      status: u?.status ?? 'ACTIVE',
      password: '',
    });
    setOpen(true);
  };

  const onSubmit = (v: Values) => {
    const base = { name: v.name, email: v.email, phone: v.phone || undefined, role: v.role, status: v.status };
    if (editing) update.mutate({ ...base, id: editing.id });
    else create.mutate({ ...base, password: v.password ?? '' });
  };

  const rows = (users.data ?? []).filter((u) => (role === 'all' || u.role === role) && matchesQuery(query, u.name, u.email, u.phone));
  const columns: Column<UserAccount>[] = [
    {
      key: 'name',
      header: 'Name',
      cell: (u) =>
        u.role === 'RESIDENT' ? (
          <Link href={`/admin/residents/${u.id}`} className="font-medium hover:underline">
            {u.name}
          </Link>
        ) : (
          <span className="font-medium">{u.name}</span>
        ),
    },
    { key: 'email', header: 'Email', cell: (u) => <span className="text-subtle">{u.email}</span> },
    { key: 'phone', header: 'Phone', cell: (u) => <span className="text-subtle tabular">{u.phone || '—'}</span> },
    { key: 'role', header: 'Role', cell: (u) => humanize(u.role) },
    { key: 'status', header: 'Status', cell: (u) => <StatusBadge map={ACCOUNT_STATUS} value={u.status} /> },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (u) => (
        <RowActions
          label={`Actions for ${u.name}`}
          actions={[
            { label: 'View resident details', icon: Eye, hidden: u.role !== 'RESIDENT', onSelect: () => router.push(`/admin/residents/${u.id}`) },
            { label: 'Edit account', icon: Pencil, onSelect: () => openForm(u) },
            { label: 'Delete account', icon: Trash, destructive: true, onSelect: () => setDeleting(u) },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="User accounts"
        description="Sign-in, role and status for admins, staff and residents. Assign residents to units from the Units page."
        actions={
          <Button onClick={() => openForm(null)}>
            <UserPlus /> Add account
          </Button>
        }
      />
      <Section flush>
        <Toolbar>
          <SearchInput value={query} onChange={setQuery} placeholder="Search by name, email or phone" />
          <Select value={role} onValueChange={(v) => setRole(v as typeof role)}>
            <SelectTrigger className="sm:w-44" aria-label="Filter by role">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              {ROLE_OPTIONS.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-[13px] text-muted-foreground sm:ml-auto tabular">{rows.length} accounts</span>
        </Toolbar>
        <DataTable
          caption="User accounts"
          columns={columns}
          rows={rows}
          getRowId={(u) => u.id}
          loading={users.isLoading}
          error={users.error}
          onRetry={users.refetch}
          empty={{ icon: Users, title: 'No accounts match these filters' }}
        />
      </Section>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Edit account' : 'Add account'}
        description={editing ? editing.email : 'The person signs in with this email and password.'}
        form={form}
        onSubmit={onSubmit}
        submitLabel={editing ? 'Save changes' : 'Create account'}
        pending={create.isPending || update.isPending}
      >
        <TextField<Values> name="name" label="Full name" required placeholder="Priya Nair" />
        <TextField<Values> name="email" label="Email" type="email" required placeholder="priya@example.com" />
        <TextField<Values> name="phone" label="Phone" type="tel" placeholder="+919876500001" description="Used for SMS and WhatsApp notices" />
        {!editing && <TextField<Values> name="password" label="Initial password" type="password" required autoComplete="new-password" />}
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField<Values> name="role" label="Role" required options={ROLE_OPTIONS} />
          <SelectField<Values>
            name="status"
            label="Status"
            options={[
              { value: 'ACTIVE', label: 'Active' },
              { value: 'INACTIVE', label: 'Inactive' },
            ]}
          />
        </div>
      </FormDialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'account'}?`}
        description={`${deleting?.email ?? ''} loses access immediately. Unit assignments for this person may also be removed.`}
        confirmLabel="Delete account"
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </>
  );
}
