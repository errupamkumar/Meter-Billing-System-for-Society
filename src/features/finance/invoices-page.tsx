'use client';

/** Invoice register: filter by status, period and customer; open, issue or record payments from the row. */
import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Plus, ReceiptIndianRupee } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/primitives';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DataTable, SearchInput, Toolbar, matchesQuery, type Column } from '@/components/shared/data-table';
import { PageHeader, Section } from '@/components/shared/page';
import { Badge, type BadgeTone } from '@/components/ui/primitives';
import { csvFileName, downloadCsv, toCsv } from '@/lib/csv';
import { formatDate } from '@/lib/format';
import { financeApi, fk, useCan, useParties, type Invoice, type InvoiceStatus } from './api';
import { Amount, Gate } from './components';

export const INVOICE_STATUS: Record<InvoiceStatus | 'OVERDUE', { label: string; tone: BadgeTone }> = {
  DRAFT: { label: 'Draft', tone: 'neutral' },
  ISSUED: { label: 'Unpaid', tone: 'info' },
  PARTIALLY_PAID: { label: 'Part paid', tone: 'warning' },
  PAID: { label: 'Paid', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  OVERDUE: { label: 'Overdue', tone: 'danger' },
};

export function InvoiceStatusBadge({ invoice }: { invoice: Pick<Invoice, 'status' | 'overdue'> }) {
  const s = invoice.overdue ? INVOICE_STATUS.OVERDUE : INVOICE_STATUS[invoice.status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

const FILTERS = [
  { value: 'ALL', label: 'All invoices' },
  { value: 'OPEN', label: 'Unpaid' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'DRAFT', label: 'Drafts' },
  { value: 'PAID', label: 'Paid' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

function InvoicesContent() {
  const router = useRouter();
  const { can } = useCan();
  const parties = useParties();
  const [status, setStatus] = React.useState('ALL');
  const [partyId, setPartyId] = React.useState('ALL');
  const [query, setQuery] = React.useState('');
  const params = { status: status === 'ALL' ? undefined : status, partyId: partyId === 'ALL' ? undefined : partyId };
  const list = useQuery({ queryKey: fk.invoices(params), queryFn: () => financeApi.invoices(params) });
  const rows = (list.data ?? []).filter((i) => matchesQuery(query, i.number, i.party.name, i.notes));
  const customers = (parties.data ?? []).filter((p) => p.type !== 'VENDOR');

  const columns: Column<Invoice>[] = [
    {
      key: 'number',
      header: 'Invoice',
      cell: (i) => (
        <Link href={`/finance/invoices/${i.id}`} className="font-mono text-[13px] hover:underline">
          {i.number}
        </Link>
      ),
    },
    { key: 'party', header: 'Customer', cell: (i) => <span className="font-medium">{i.party.name}</span> },
    { key: 'date', header: 'Date', cell: (i) => formatDate(i.date) },
    { key: 'due', header: 'Due', cell: (i) => formatDate(i.dueDate) },
    { key: 'status', header: 'Status', cell: (i) => <InvoiceStatusBadge invoice={i} /> },
    { key: 'total', header: 'Total', align: 'right', cell: (i) => <Amount value={i.total} /> },
    { key: 'balance', header: 'Balance', align: 'right', cell: (i) => (i.balance > 0 && i.status !== 'DRAFT' && i.status !== 'CANCELLED' ? <Amount value={i.balance} className="font-medium" /> : <span className="text-muted-foreground">—</span>) },
  ];

  const exportCsv = () =>
    downloadCsv(
      csvFileName('invoices', status === 'ALL' ? undefined : status.toLowerCase()),
      toCsv(rows, [
        { header: 'Invoice', value: (i) => i.number },
        { header: 'Customer', value: (i) => i.party.name },
        { header: 'GSTIN', value: (i) => i.party.gstin },
        { header: 'Date', value: (i) => i.date },
        { header: 'Due date', value: (i) => i.dueDate },
        { header: 'Status', value: (i) => (i.overdue ? 'Overdue' : INVOICE_STATUS[i.status].label) },
        { header: 'Taxable value', value: (i) => i.subtotal },
        { header: 'GST', value: (i) => i.taxTotal },
        { header: 'Total', value: (i) => i.total },
        { header: 'Received', value: (i) => i.amountPaid },
        { header: 'Balance', value: (i) => i.balance },
      ]),
    );

  return (
    <>
      <PageHeader
        title="Invoices"
        description="Sales invoices to customers: hall hire, parking, services and other income."
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}>
              Export CSV
            </Button>
            {can('INVOICE_CREATE') && (
              <Button asChild>
                <Link href="/finance/invoices/new">
                  <Plus /> New invoice
                </Link>
              </Button>
            )}
          </>
        }
      />
      <Section flush>
        <Toolbar className="sm:items-end">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="inv-status">Show</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="inv-status" className="sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FILTERS.map((f) => (
                  <SelectItem key={f.value} value={f.value}>
                    {f.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="inv-party">Customer</Label>
            <Select value={partyId} onValueChange={setPartyId}>
              <SelectTrigger id="inv-party" className="sm:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All customers</SelectItem>
                {customers.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <SearchInput value={query} onChange={setQuery} placeholder="Number, customer or note" label="Search invoices" className="sm:ml-auto" />
        </Toolbar>
        <DataTable
          caption="Invoices"
          columns={columns}
          rows={rows}
          getRowId={(i) => i.id}
          loading={list.isLoading}
          error={list.error}
          onRetry={list.refetch}
          rowClassName={() => 'cursor-pointer'}
          empty={{
            icon: ReceiptIndianRupee,
            title: list.data?.length ? 'No invoices match' : 'No invoices yet',
            description: list.data?.length ? 'Try another filter.' : 'Raise your first invoice for hall hire, parking or any other income.',
            action: can('INVOICE_CREATE') && !list.data?.length ? (
              <Button onClick={() => router.push('/finance/invoices/new')}>
                <Plus /> New invoice
              </Button>
            ) : undefined,
          }}
        />
      </Section>
    </>
  );
}

export function InvoicesPage() {
  return (
    <Gate permission="FINANCE_VIEW" module="invoicing">
      <InvoicesContent />
    </Gate>
  );
}
