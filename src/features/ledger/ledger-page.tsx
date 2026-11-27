'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { endOfMonth, startOfMonth, subMonths } from 'date-fns';
import { BookUser } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/primitives';
import { DataTable, Toolbar, type Column } from '@/components/shared/data-table';
import { EmptyState, ErrorState, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { api } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';
import { formatCurrency, formatDate, toIsoDate, toNumber } from '@/lib/format';
import { keys } from '@/lib/query';
import type { LedgerEntry } from '@/types/api';
import { useResidentDashboard } from '@/features/dashboard/api';
import { DocumentActions } from '@/features/billing/bill-document';

const fetchLedger = async (p: { userId: string; unitId: string; fromDate: string; toDate: string }) =>
  (await api.get<LedgerEntry[]>('/ledger', { params: p })).data;

export function LedgerPage() {
  const session = useSession();
  const dashboard = useResidentDashboard();
  // v1 default range: start of last month to end of this month
  const [from, setFrom] = React.useState(() => toIsoDate(startOfMonth(subMonths(new Date(), 1))));
  const [to, setTo] = React.useState(() => toIsoDate(endOfMonth(new Date())));
  const userId = session?.userId;
  const unitId = dashboard.data?.unitId ?? undefined;
  const params = userId && unitId && from && to && from <= to ? { userId, unitId, fromDate: from, toDate: to } : null;

  const ledger = useQuery({ queryKey: keys.ledger(params), queryFn: () => fetchLedger(params!), enabled: !!params });

  const columns: Column<LedgerEntry>[] = [
    { key: 'date', header: 'Date', cell: (e) => <span className="whitespace-nowrap">{formatDate(e.entryDate)}</span> },
    {
      key: 'narration',
      header: 'Particulars',
      cell: (e) => (
        <div className="flex flex-col">
          <span>{e.narration}</span>
          {e.documentNumber && e.documentNumber !== 'OpeningBalance' && <span className="font-mono text-xs text-muted-foreground">{e.documentNumber}</span>}
        </div>
      ),
    },
    { key: 'debit', header: 'Debit', align: 'right', cell: (e) => ((toNumber(e.debitAmount) ?? 0) > 0 ? formatCurrency(e.debitAmount) : '—') },
    { key: 'credit', header: 'Credit', align: 'right', cell: (e) => ((toNumber(e.creditAmount) ?? 0) > 0 ? formatCurrency(e.creditAmount) : '—') },
    { key: 'balance', header: 'Balance', align: 'right', cell: (e) => <span className="font-medium">{formatCurrency(e.balanceAfterTransaction)}</span> },
  ];

  const unitLine = [dashboard.data?.unitNumber, dashboard.data?.buildingName, dashboard.data?.complexName].filter(Boolean).join(', ');
  const entries = ledger.data ?? [];
  const closing = entries.length ? entries[entries.length - 1].balanceAfterTransaction : null;

  return (
    <>
      <PageHeader
        title="Account statement"
        description="Bills debited and payments credited to your unit, with the running balance."
        actions={params && entries.length > 0 ? <DocumentActions elementId="ledger-document" fileName={`Statement-${unitLine.split(',')[0] || 'unit'}-${from}-to-${to}.pdf`} /> : undefined}
      />
      {dashboard.isLoading ? (
        <Section>
          <LoadingRows rows={4} />
        </Section>
      ) : dashboard.error ? (
        <Section>
          <ErrorState error={dashboard.error} onRetry={dashboard.refetch} />
        </Section>
      ) : !unitId ? (
        <Section>
          <EmptyState icon={BookUser} title="No unit is linked to your account" description="The statement needs a unit. Ask your society office to assign your unit." />
        </Section>
      ) : (
        <Section flush>
          <Toolbar className="no-print sm:items-end">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ledger-from">From</Label>
              <Input id="ledger-from" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="sm:w-44" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ledger-to">To</Label>
              <Input id="ledger-to" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="sm:w-44" />
            </div>
            {closing !== null && (
              <p className="text-[13px] text-subtle sm:ml-auto">
                Closing balance <span className="font-medium text-foreground tabular">{formatCurrency(closing)}</span>
              </p>
            )}
          </Toolbar>
          <div id="ledger-document" className="bg-card">
            <div className="hidden px-5 pt-5 print:block">
              <p className="text-base font-medium">Account statement</p>
              <p className="text-xs">
                {session?.name} ({session?.email}) · {unitLine} · {formatDate(from)} to {formatDate(to)}
              </p>
            </div>
            <DataTable
              caption="Ledger entries"
              columns={columns}
              rows={entries}
              getRowId={(e) => e.id ?? `${e.entryDate}-${e.documentNumber}-${e.narration}`}
              loading={ledger.isLoading}
              error={ledger.error}
              onRetry={ledger.refetch}
              empty={{ icon: BookUser, title: 'No entries in this period', description: 'Try a wider date range.' }}
            />
          </div>
        </Section>
      )}
    </>
  );
}
