'use client';

/** Customers (invoiced) and vendors (paid), with what each owes or is owed. */
import * as React from 'react';
import { Contact, Pencil, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/primitives';
import { DataTable, SearchInput, Toolbar, matchesQuery, type Column } from '@/components/shared/data-table';
import { PageHeader, Section } from '@/components/shared/page';
import { RowActions } from '@/components/shared/row-actions';
import { cn } from '@/lib/utils';
import { useCan, useParties, type Party, type PartyType } from './api';
import { Amount, Gate } from './components';
import { PARTY_TYPES, PartyDialog } from './dialogs';

function PartiesContent() {
  const { can } = useCan();
  const parties = useParties();
  const [type, setType] = React.useState<'ALL' | PartyType>('ALL');
  const [query, setQuery] = React.useState('');
  const [editing, setEditing] = React.useState<Party | null | undefined>(undefined);
  const rows = (parties.data ?? []).filter((p) => (type === 'ALL' || p.type === type || p.type === 'BOTH') && matchesQuery(query, p.name, p.gstin, p.email, p.phone));

  const columns: Column<Party>[] = [
    {
      key: 'name',
      header: 'Name',
      cell: (p) => (
        <div className="flex flex-col">
          <span className={cn('font-medium', !p.active && 'text-muted-foreground')}>{p.name}</span>
          {p.gstin && <span className="font-mono text-xs text-muted-foreground">{p.gstin}</span>}
        </div>
      ),
    },
    { key: 'type', header: 'Type', cell: (p) => <Badge tone="neutral">{PARTY_TYPES.find((t) => t.value === p.type)?.label}</Badge> },
    { key: 'contact', header: 'Contact', cell: (p) => <span className="text-subtle">{[p.phone, p.email].filter(Boolean).join(' · ') || '—'}</span> },
    { key: 'receivable', header: 'Owes us', align: 'right', cell: (p) => (p.receivable > 0 ? <Amount value={p.receivable} /> : <span className="text-muted-foreground">—</span>) },
    { key: 'payable', header: 'We owe', align: 'right', cell: (p) => (p.payable > 0 ? <Amount value={p.payable} /> : <span className="text-muted-foreground">—</span>) },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (p) => <RowActions label={`Actions for ${p.name}`} actions={[{ label: 'Edit details', icon: Pencil, hidden: !can('PARTY_MANAGE'), onSelect: () => setEditing(p) }]} />,
    },
  ];

  return (
    <>
      <PageHeader
        title="Customers and vendors"
        description="Who the society invoices and who it pays."
        actions={
          can('PARTY_MANAGE') && (
            <Button onClick={() => setEditing(null)}>
              <Plus /> Add
            </Button>
          )
        }
      />
      <Section flush>
        <Toolbar>
          <div role="group" aria-label="Show" className="inline-flex rounded-md border p-0.5">
            {(['ALL', 'CUSTOMER', 'VENDOR'] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={type === t}
                onClick={() => setType(t)}
                className={cn('h-7 rounded-[5px] px-2.5 text-[13px]', type === t ? 'bg-selected font-medium' : 'text-subtle hover:text-foreground')}
              >
                {t === 'ALL' ? 'All' : t === 'CUSTOMER' ? 'Customers' : 'Vendors'}
              </button>
            ))}
          </div>
          <SearchInput value={query} onChange={setQuery} placeholder="Name, GSTIN, phone" label="Search customers and vendors" className="sm:ml-auto" />
        </Toolbar>
        <DataTable
          caption="Customers and vendors"
          columns={columns}
          rows={rows}
          getRowId={(p) => p.id}
          loading={parties.isLoading}
          error={parties.error}
          onRetry={parties.refetch}
          empty={{ icon: Contact, title: 'No customers or vendors yet', description: 'Add them here, or while raising an invoice or recording an expense.' }}
        />
      </Section>
      <PartyDialog open={editing !== undefined} onOpenChange={(o) => !o && setEditing(undefined)} party={editing ?? null} defaultType={type === 'VENDOR' ? 'VENDOR' : 'CUSTOMER'} />
    </>
  );
}

export function PartiesPage() {
  return (
    <Gate permission="FINANCE_VIEW">
      <PartiesContent />
    </Gate>
  );
}
