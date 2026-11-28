'use client';

import * as React from 'react';
import { Receipt, X } from 'lucide-react';
import { useBill } from '@/features/billing/api';
import { ReceiptDialog } from './receipt';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/primitives';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DataTable, Pagination, Toolbar, type Column } from '@/components/shared/data-table';
import { ExportCsvButton, EXPORT_LIMIT } from '@/components/shared/export-button';
import { IdTag, PageHeader, Section, shortId } from '@/components/shared/page';
import { csvFileName } from '@/lib/csv';
import { formatCurrency, formatDateTime } from '@/lib/format';
import type { Payment } from '@/types/api';
import { useUsers } from '@/features/people/api';
import { PAYMENT_MODES, paymentsApi, usePaymentSearch, type PaymentSearch } from './api';

const ALL = 'all';

function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function TransactionsPage() {
  const users = useUsers();
  const [page, setPage] = React.useState(0);
  const [resident, setResidentRaw] = React.useState(ALL);
  const [recordedBy, setRecordedByRaw] = React.useState(ALL);
  const [mode, setModeRaw] = React.useState(ALL);
  const [billId, setBillIdRaw] = React.useState('');
  const [from, setFromRaw] = React.useState('');
  const [to, setToRaw] = React.useState('');
  // Every filter change returns to the first page.
  const resetting = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(0);
  };
  const setResident = resetting(setResidentRaw);
  const setRecordedBy = resetting(setRecordedByRaw);
  const setMode = resetting(setModeRaw);
  const setBillId = resetting(setBillIdRaw);
  const setFrom = resetting(setFromRaw);
  const setTo = resetting(setToRaw);
  const debouncedBill = useDebounced(billId.trim());

  const filters: Omit<PaymentSearch, 'page' | 'size'> = {
    userId: resident === ALL ? undefined : resident,
    receivedById: recordedBy === ALL ? undefined : recordedBy,
    billId: debouncedBill || undefined,
    paymentMode: mode === ALL ? undefined : mode,
    startDate: from ? `${from}T00:00:00` : undefined,
    endDate: to ? `${to}T23:59:59` : undefined,
  };
  const query = usePaymentSearch({ ...filters, page, size: 10 });
  const [receipt, setReceipt] = React.useState<Payment | null>(null);
  const receiptBill = useBill(receipt?.billId);

  const residents = (users.data ?? []).filter((u) => u.role === 'RESIDENT');
  const recorders = (users.data ?? []).filter((u) => u.role !== 'RESIDENT');
  const filtered = resident !== ALL || recordedBy !== ALL || mode !== ALL || !!billId || !!from || !!to;
  const clear = () => {
    setResident(ALL);
    setRecordedBy(ALL);
    setMode(ALL);
    setBillId('');
    setFrom('');
    setTo('');
  };

  const columns: Column<Payment>[] = [
    { key: 'date', header: 'Date', cell: (p) => <span className="whitespace-nowrap">{formatDateTime(p.paymentDate)}</span> },
    { key: 'resident', header: 'Resident', cell: (p) => <span className="font-medium">{p.userName || p.userId}</span> },
    { key: 'amount', header: 'Amount', align: 'right', cell: (p) => <span className="font-medium">{formatCurrency(p.amountPaid)}</span> },
    { key: 'mode', header: 'Mode', cell: (p) => p.paymentMode ?? '—' },
    { key: 'bill', header: 'Bill', cell: (p) => <IdTag title={p.billId}>{shortId(p.billId)}</IdTag> },
    {
      key: 'reference',
      header: 'Reference',
      cell: (p) => (
        <div className="flex max-w-xs flex-col">
          {p.transactionId && <span className="font-mono text-xs">{p.transactionId}</span>}
          {p.notes && <span className="truncate text-xs text-muted-foreground">{p.notes}</span>}
          {!p.transactionId && !p.notes && '—'}
        </div>
      ),
    },
    { key: 'by', header: 'Recorded by', cell: (p) => <span className="text-subtle">{p.receivedByUserName || p.receivedByUserId || 'System'}</span> },
    {
      key: 'receipt',
      header: <span className="sr-only">Receipt</span>,
      align: 'right',
      cell: (p) => (
        <Button variant="ghost" size="sm" onClick={() => setReceipt(p)} aria-label={`Receipt for ${p.userName ?? 'payment'}, ${formatCurrency(p.amountPaid)}`}>
          <Receipt /> Receipt
        </Button>
      ),
    },
  ];

  const data = query.data;
  return (
    <>
      <PageHeader
        title="Transactions"
        description="Every payment recorded against bills, newest first."
        actions={
          <ExportCsvButton<Payment>
            noun="payments"
            fileName={csvFileName('transactions', from || undefined, to || undefined)}
            disabled={!data?.totalElements}
            fetchRows={async () => {
              const all = await paymentsApi.search({ ...filters, page: 0, size: EXPORT_LIMIT });
              return { rows: all.content, total: all.totalElements };
            }}
            columns={[
              { header: 'Date', value: (p) => p.paymentDate },
              { header: 'Resident', value: (p) => p.userName ?? p.userId },
              { header: 'Amount', value: (p) => Number(p.amountPaid) },
              { header: 'Mode', value: (p) => p.paymentMode },
              { header: 'Reference', value: (p) => p.transactionId },
              { header: 'Notes', value: (p) => p.notes },
              { header: 'Bill ID', value: (p) => p.billId },
              { header: 'Recorded by', value: (p) => p.receivedByUserName ?? p.receivedByUserId ?? 'System' },
            ]}
          />
        }
      />
      <Section flush>
        <Toolbar className="sm:items-end">
          <div className="grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="f-resident">Resident</Label>
              <Select value={resident} onValueChange={setResident}>
                <SelectTrigger id="f-resident">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All residents</SelectItem>
                  {residents.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="f-by">Recorded by</Label>
              <Select value={recordedBy} onValueChange={setRecordedBy}>
                <SelectTrigger id="f-by">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Anyone</SelectItem>
                  {recorders.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="f-mode">Mode</Label>
              <Select value={mode} onValueChange={setMode}>
                <SelectTrigger id="f-mode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All modes</SelectItem>
                  {PAYMENT_MODES.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="f-bill">Bill ID</Label>
              <Input id="f-bill" value={billId} onChange={(e) => setBillId(e.target.value)} placeholder="Full bill ID" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="f-from">From</Label>
              <Input id="f-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} max={to || undefined} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="f-to">To</Label>
              <Input id="f-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} min={from || undefined} />
            </div>
          </div>
          {filtered && (
            <Button variant="ghost" size="sm" onClick={clear} className="shrink-0">
              <X /> Clear
            </Button>
          )}
        </Toolbar>
        <DataTable
          caption="Transactions"
          columns={columns}
          rows={data?.content}
          getRowId={(p) => p.id}
          loading={query.isLoading}
          error={query.error}
          onRetry={query.refetch}
          empty={{ icon: Receipt, title: filtered ? 'No transactions match these filters' : 'No payments recorded yet' }}
        />
        <Pagination page={page} totalPages={data?.totalPages ?? 0} totalElements={data?.totalElements} onPageChange={setPage} disabled={query.isFetching} />
      </Section>
      <ReceiptDialog payment={receipt} bill={receiptBill.data} onOpenChange={(o) => !o && setReceipt(null)} />
    </>
  );
}
