'use client';

/** Receivables (customers who owe the society) and payables (vendors the society owes), by age. */
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Wallet } from 'lucide-react';
import { DataTable, type Column } from '@/components/shared/data-table';
import { PageHeader, Section } from '@/components/shared/page';
import { Card } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { csvFileName, downloadCsv, toCsv } from '@/lib/csv';
import { formatCurrency, formatDate } from '@/lib/format';
import { useSession } from '@/lib/auth/session';
import { financeApi, fk, type AgingRow } from './api';
import { Amount, Gate } from './components';

const BUCKETS: { key: keyof AgingRow; label: string }[] = [
  { key: 'notDue', label: 'Not yet due' },
  { key: 'd1to30', label: '1–30 days' },
  { key: 'd31to60', label: '31–60 days' },
  { key: 'd61to90', label: '61–90 days' },
  { key: 'over90', label: 'Over 90 days' },
];

function AgingContent({ kind }: { kind: 'receivables' | 'payables' }) {
  const receivable = kind === 'receivables';
  const session = useSession();
  const q = useQuery({ queryKey: fk.report(kind, {}), queryFn: receivable ? financeApi.receivables : financeApi.payables });
  const data = q.data;
  const columns: Column<AgingRow>[] = [
    { key: 'party', header: receivable ? 'Customer' : 'Vendor', cell: (r) => <span className="font-medium">{r.partyName}</span> },
    { key: 'docs', header: receivable ? 'Invoices' : 'Bills', align: 'right', cell: (r) => <span className="tabular">{r.documents}</span> },
    ...BUCKETS.map((b) => ({
      key: b.key,
      header: b.label,
      align: 'right' as const,
      cell: (r: AgingRow) => ((r[b.key] as number) > 0 ? <Amount value={r[b.key] as number} className={b.key === 'over90' ? 'text-destructive' : undefined} /> : <span className="text-muted-foreground">—</span>),
    })),
    { key: 'total', header: 'Total', align: 'right', cell: (r) => <Amount value={r.total} className="font-medium" /> },
  ];
  const exportCsv = () =>
    data &&
    downloadCsv(
      csvFileName(kind, data.asOf),
      toCsv([...data.rows, data.total], [
        { header: receivable ? 'Customer' : 'Vendor', value: (r) => r.partyName },
        { header: 'Documents', value: (r) => r.documents },
        ...BUCKETS.map((b) => ({ header: b.label, value: (r: AgingRow) => r[b.key] as number })),
        { header: 'Total', value: (r) => r.total },
      ]),
    );

  return (
    <>
      <PageHeader
        title={receivable ? 'Receivables' : 'Payables'}
        description={receivable ? 'Unpaid invoices by how long they are past due.' : 'Unpaid vendor bills by how long they are past due.'}
        actions={
          <Button variant="secondary" onClick={exportCsv} disabled={!data?.rows.length}>
            Export CSV
          </Button>
        }
      />
      {data && (
        <div className="mb-6 grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
          {BUCKETS.map((b) => (
            <Card key={b.key} className="px-4 py-3">
              <p className="text-xs text-subtle">{b.label}</p>
              <p className="mt-1 text-lg font-medium tabular">{formatCurrency(data.total[b.key] as number)}</p>
            </Card>
          ))}
          <Card className="px-4 py-3">
            <p className="text-xs text-subtle">Total outstanding</p>
            <p className="mt-1 text-lg font-medium tabular">{formatCurrency(data.total.total)}</p>
          </Card>
        </div>
      )}
      <Section flush title={`As of ${data ? formatDate(data.asOf) : '…'}`}>
        <DataTable
          caption={receivable ? 'Receivables ageing' : 'Payables ageing'}
          columns={columns}
          rows={data?.rows}
          getRowId={(r) => r.partyId ?? r.partyName}
          loading={q.isLoading}
          error={q.error}
          onRetry={q.refetch}
          empty={{ icon: Wallet, title: receivable ? 'Nobody owes the society on invoices' : 'The society owes no vendor', description: receivable ? 'Unpaid invoices appear here.' : 'Unpaid expenses recorded as vendor bills appear here.' }}
        />
      </Section>
      {receivable && data?.memberDues !== null && data?.memberDues !== undefined && (
        <Section className="mt-6" title="Member maintenance dues" description="From society billing (maintenance bills less payments), posted to the books.">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-2xl font-medium tabular">{formatCurrency(data.memberDues)}</p>
            {session?.role === 'admin' && (
              <Link href="/finance/maintenance/collections" className="text-[13px] text-primary hover:underline">
                Follow up unit by unit in Collections
              </Link>
            )}
          </div>
        </Section>
      )}
    </>
  );
}

export function ReceivablesPage() {
  return (
    <Gate permission="FINANCE_VIEW" module="invoicing">
      <AgingContent kind="receivables" />
    </Gate>
  );
}

export function PayablesPage() {
  return (
    <Gate permission="FINANCE_VIEW" module="expenses">
      <AgingContent kind="payables" />
    </Gate>
  );
}
