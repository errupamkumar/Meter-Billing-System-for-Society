'use client';

/** Chart of accounts grouped like Tally (nature → group → ledger), with balances and opening balances. */
import * as React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BookOpen, Pencil, Plus, Trash } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/primitives';
import { NumberField, SelectField, SwitchField, TextareaField, TextField } from '@/components/ui/form';
import { SearchInput } from '@/components/shared/data-table';
import { ConfirmDialog, FormDialog } from '@/components/shared/dialogs';
import { EmptyState, ErrorState, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { RowActions } from '@/components/shared/row-actions';
import { matchesQuery } from '@/components/shared/data-table';
import { financeApi, useAccountGroups, useAccounts, useCan, useFinanceMutation, type Account, type Nature } from './api';
import { DrCr, Gate } from './components';

const NATURES: { key: Nature; label: string }[] = [
  { key: 'ASSET', label: 'Assets' },
  { key: 'LIABILITY', label: 'Liabilities' },
  { key: 'EQUITY', label: 'Capital and reserves' },
  { key: 'INCOME', label: 'Income' },
  { key: 'EXPENSE', label: 'Expenses' },
];

const schema = z.object({
  code: z.string().trim().min(1, 'Enter a code').max(20),
  name: z.string().trim().min(2, 'Enter a name').max(120),
  group: z.string({ error: 'Choose a group' }).min(1, 'Choose a group'),
  openingBalance: z.number({ error: 'Enter 0 if none' }),
  openingSide: z.enum(['DR', 'CR']),
  active: z.boolean(),
  description: z.string().max(500).optional(),
});
type Values = z.infer<typeof schema>;

function AccountDialog({ account, open, onOpenChange }: { account: Account | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const groups = useAccountGroups();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      code: account?.code ?? '',
      name: account?.name ?? '',
      group: account?.group ?? '',
      openingBalance: Math.abs(account?.openingBalance ?? 0),
      openingSide: (account?.openingBalance ?? 0) < 0 ? 'CR' : 'DR',
      active: account?.active ?? true,
      description: account?.description ?? '',
    },
  });
  const save = useFinanceMutation({
    mutationFn: financeApi.saveAccount,
    success: (a) => (account ? `${a.name} updated` : `${a.name} added`),
    error: 'Could not save the account',
    onSuccess: () => onOpenChange(false),
  });
  return (
    <FormDialog<Values>
      open={open}
      onOpenChange={onOpenChange}
      title={account ? `Edit ${account.name}` : 'New account'}
      description={account?.system ? 'Used by automatic postings: the group cannot change and it stays active.' : undefined}
      form={form}
      submitLabel={account ? 'Save changes' : 'Add account'}
      pending={save.isPending}
      onSubmit={(v) =>
        save.mutate({
          id: account?.id,
          code: v.code,
          name: v.name,
          group: v.group as Account['group'],
          openingBalance: v.openingSide === 'CR' ? -v.openingBalance : v.openingBalance,
          active: v.active,
          description: v.description || null,
        })
      }
    >
      <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
        <TextField<Values> name="code" label="Code" required placeholder="5210" className="font-mono" />
        <TextField<Values> name="name" label="Name" required placeholder="Garden maintenance" />
      </div>
      <SelectField<Values>
        name="group"
        label="Group"
        required
        disabled={account?.system}
        options={(groups.data ?? []).map((g) => ({ value: g.key, label: `${g.label} · ${NATURES.find((n) => n.key === g.nature)?.label}` }))}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField<Values> name="openingBalance" label="Opening balance (₹)" step="0.01" min="0" />
        <SelectField<Values>
          name="openingSide"
          label="Side"
          options={[
            { value: 'DR', label: 'Debit (asset or expense)' },
            { value: 'CR', label: 'Credit (liability, capital or income)' },
          ]}
        />
      </div>
      <SwitchField<Values> name="active" label="Active" description="Inactive accounts keep their history but cannot be used in new entries." disabled={account?.system} />
      <TextareaField<Values> name="description" label="Description" rows={2} />
    </FormDialog>
  );
}

function AccountsContent() {
  const { can } = useCan();
  const accounts = useAccounts();
  const [query, setQuery] = React.useState('');
  const [editing, setEditing] = React.useState<Account | null | undefined>(undefined);
  const [deleting, setDeleting] = React.useState<Account | null>(null);
  const del = useFinanceMutation({ mutationFn: financeApi.deleteAccount, success: 'Account deleted', error: 'Could not delete the account', onSuccess: () => setDeleting(null) });

  if (accounts.error) return <Section><ErrorState error={accounts.error} onRetry={accounts.refetch} /></Section>;
  if (!accounts.data) return <Section><LoadingRows rows={10} /></Section>;
  const list = accounts.data.filter((a) => matchesQuery(query, a.code, a.name, a.groupLabel));

  return (
    <>
      <PageHeader
        title="Chart of accounts"
        description="Every ledger the society keeps, grouped the way Tally groups them. Balances include opening balances."
        actions={
          can('ACCOUNTS_MANAGE') && (
            <Button onClick={() => setEditing(null)}>
              <Plus /> New account
            </Button>
          )
        }
      />
      <div className="mb-4 flex justify-end">
        <SearchInput value={query} onChange={setQuery} placeholder="Code, name or group" label="Search accounts" />
      </div>
      {list.length === 0 ? (
        <Section>
          <EmptyState icon={BookOpen} title="No accounts match" />
        </Section>
      ) : (
        <div className="flex flex-col gap-6">
          {NATURES.map((n) => {
            const inNature = list.filter((a) => a.nature === n.key);
            if (!inNature.length) return null;
            const groups = [...new Set(inNature.map((a) => a.groupLabel))];
            return (
              <Section key={n.key} flush title={n.label}>
                <table className="w-full text-sm" aria-label={n.label}>
                  <tbody>
                    {groups.map((g) => (
                      <React.Fragment key={g}>
                        <tr className="bg-raised/50">
                          <th colSpan={4} scope="colgroup" className="px-5 py-2 text-left text-xs font-medium text-subtle">
                            {g}
                          </th>
                        </tr>
                        {inNature
                          .filter((a) => a.groupLabel === g)
                          .map((a) => (
                            <tr key={a.id} className="border-t">
                              <td className="w-20 px-5 py-2.5 font-mono text-xs text-muted-foreground">{a.code}</td>
                              <td className="py-2.5">
                                {can('REPORTS_VIEW') ? (
                                  <Link href={`/finance/ledger?account=${a.id}`} className={cn('hover:underline', !a.active && 'text-muted-foreground')}>
                                    {a.name}
                                  </Link>
                                ) : (
                                  <span className={cn(!a.active && 'text-muted-foreground')}>{a.name}</span>
                                )}
                                {a.system && <Badge tone="neutral" className="ml-2">System</Badge>}
                                {!a.active && <Badge tone="neutral" className="ml-2">Inactive</Badge>}
                              </td>
                              <td className="px-3 py-2.5 text-right">
                                <DrCr value={a.balance} />
                              </td>
                              <td className="w-14 px-3 py-1.5 text-right">
                                {can('ACCOUNTS_MANAGE') && (
                                  <RowActions
                                    label={`Actions for ${a.name}`}
                                    actions={[
                                      { label: 'Edit account', icon: Pencil, onSelect: () => setEditing(a) },
                                      { label: 'Delete account', icon: Trash, destructive: true, hidden: a.system, onSelect: () => setDeleting(a) },
                                    ]}
                                  />
                                )}
                              </td>
                            </tr>
                          ))}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </Section>
            );
          })}
        </div>
      )}
      {editing !== undefined && <AccountDialog account={editing} open onOpenChange={(o) => !o && setEditing(undefined)} />}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? ''}?`}
        description="Only accounts with no entries can be deleted. Mark used accounts inactive instead."
        confirmLabel="Delete account"
        pending={del.isPending}
        onConfirm={() => deleting && del.mutate(deleting.id)}
      />
    </>
  );
}

export function AccountsPage() {
  return (
    <Gate permission="FINANCE_VIEW" module="accounting">
      <AccountsContent />
    </Gate>
  );
}
