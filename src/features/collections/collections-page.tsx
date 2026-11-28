'use client';

/**
 * Collections: dues and follow-up for one billing period (admin and staff).
 * Market pattern (ADDA, ApnaComplex, MyGate): defaulter list, reminders and offline receipts in one
 * place. Built on existing endpoints: no business rule changes.
 */
import * as React from 'react';
import { Bell, Download, Eye, HandCoins, Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, Label } from '@/components/ui/primitives';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DataTable, SearchInput, Toolbar, matchesQuery, type Column } from '@/components/shared/data-table';
import { ConfirmDialog } from '@/components/shared/dialogs';
import { EmptyState, PageHeader, Section } from '@/components/shared/page';
import { RowActions } from '@/components/shared/row-actions';
import { BILL_STATUS, StatusBadge } from '@/components/shared/status';
import { csvFileName, downloadCsv, toCsv } from '@/lib/csv';
import { formatCurrency, formatDate, formatPeriod } from '@/lib/format';
import { notify } from '@/lib/notify';
import type { Bill } from '@/types/api';
import { useComplexLookup } from '@/features/property/api';
import { BillDocument, BillStatusLine, DocumentActions } from '@/features/billing/bill-document';
import { previousMonth } from '@/features/billing/api';
import { PeriodPicker } from '@/features/billing/period-picker';
import { RecordPaymentDialog } from '@/features/payments/record-payment-dialog';
import { useCollections, useSendReminder } from './api';
import {
  isUnpaid,
  matchesFilter,
  reminderMessage,
  sortForFollowUp,
  summarize,
  type CollectionFilter,
  type CollectionRow,
} from './collections';

const FILTERS: { value: CollectionFilter; label: string }[] = [
  { value: 'all', label: 'All units' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'paid', label: 'Paid' },
  { value: 'not-generated', label: 'Not billed' },
];

function RateCard({ rate, collected, billed, loading }: { rate: number | null; collected: number; billed: number; loading: boolean }) {
  const pct = rate === null ? null : Math.round(rate * 1000) / 10;
  return (
    <Card className="h-full px-5 py-4">
      <p className="text-[13px] text-subtle">Collection rate</p>
      <p className="mt-1.5 text-[28px] leading-8 font-medium tabular">{loading ? '…' : pct === null ? '—' : `${pct}%`}</p>
      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-raised"
        role="progressbar"
        aria-label="Collection rate"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct ?? 0}
      >
        <div className="h-full rounded-full bg-primary transition-[width] duration-500 ease-[var(--ease-soft)]" style={{ width: `${Math.min(pct ?? 0, 100)}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground tabular">
        {formatCurrency(collected)} of {formatCurrency(billed)}
      </p>
    </Card>
  );
}

function Figure({ label, value, hint, attention }: { label: string; value: React.ReactNode; hint?: React.ReactNode; attention?: boolean }) {
  return (
    <Card className="h-full px-5 py-4">
      <p className="text-[13px] text-subtle">{label}</p>
      <p className={cn('mt-1.5 text-[28px] leading-8 font-medium tabular', attention && 'text-destructive')}>{value}</p>
      {hint && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
    </Card>
  );
}

export function CollectionsPage() {
  const complexes = useComplexLookup();
  const [chosenComplex, setChosenComplex] = React.useState<string>();
  const complexId = chosenComplex ?? complexes.data?.[0]?.id;
  const complexName = complexes.data?.find((c) => c.id === complexId)?.name;
  const [period, setPeriod] = React.useState(previousMonth);
  const [filter, setFilter] = React.useState<CollectionFilter>('all');
  const [query, setQuery] = React.useState('');
  const [paying, setPaying] = React.useState<CollectionRow | null>(null);
  const [viewing, setViewing] = React.useState<Bill | null>(null);
  const [remindAll, setRemindAll] = React.useState(false);
  const [remindingAll, setRemindingAll] = React.useState(false);

  const data = useCollections(complexId, period);
  const reminder = useSendReminder();
  const periodLabel = formatPeriod(period.year, period.month);
  const all = data.rows ?? [];
  const summary = summarize(all);
  const rows = sortForFollowUp(all.filter((r) => matchesFilter(r, filter) && matchesQuery(query, r.unitNumber, r.residentName, r.buildingName, r.billNumber)));
  const remindable = all.filter((r) => isUnpaid(r.bucket) && r.ownerUserId);
  const fmt = { money: (n: number) => formatCurrency(n), date: (d?: string | null) => formatDate(d) };

  const remind = (r: CollectionRow) => {
    if (!r.ownerUserId) return;
    reminder.mutate({ userId: r.ownerUserId, name: r.ownerName ?? r.residentName, ...reminderMessage(r, periodLabel, fmt) });
  };

  const remindEveryone = async () => {
    setRemindingAll(true);
    let sent = 0;
    for (const r of remindable) {
      try {
        await reminder.mutateAsync({ userId: r.ownerUserId!, name: r.ownerName ?? r.residentName, ...reminderMessage(r, periodLabel, fmt) });
        sent++;
      } catch {
        // the mutation already toasted the failure
      }
    }
    setRemindingAll(false);
    setRemindAll(false);
    if (sent > 1) notify.success(`Reminders sent to ${sent} residents`, periodLabel);
  };

  const exportCsv = () => {
    const csv = toCsv(sortForFollowUp(all), [
      { header: 'Unit', value: (r) => r.unitNumber },
      { header: 'Building', value: (r) => r.buildingName },
      { header: 'Resident', value: (r) => r.residentName },
      { header: 'Status', value: (r) => BILL_STATUS[r.status]?.label ?? r.status },
      { header: 'Bill number', value: (r) => r.billNumber },
      { header: 'Due date', value: (r) => r.dueDate },
      { header: 'Bill amount', value: (r) => r.billed },
      { header: 'Outstanding', value: (r) => r.outstanding },
    ]);
    downloadCsv(csvFileName('collections', complexName, period.year, String(period.month).padStart(2, '0')), csv);
  };

  const columns: Column<CollectionRow>[] = [
    {
      key: 'unit',
      header: 'Unit',
      cell: (r) => (
        <div className="flex flex-col">
          <span className="font-medium">{r.unitNumber}</span>
          <span className="text-xs text-muted-foreground">{r.buildingName ?? '—'}</span>
        </div>
      ),
    },
    { key: 'resident', header: 'Resident', cell: (r) => r.residentName ?? <span className="text-muted-foreground">Vacant</span> },
    { key: 'status', header: 'Status', cell: (r) => <StatusBadge map={BILL_STATUS} value={r.status} /> },
    { key: 'due', header: 'Due date', cell: (r) => formatDate(r.dueDate) },
    { key: 'billed', header: 'Bill amount', align: 'right', cell: (r) => (r.billId ? (r.billed === null ? '…' : formatCurrency(r.billed)) : '—') },
    {
      key: 'outstanding',
      header: 'Outstanding',
      align: 'right',
      cell: (r) =>
        r.outstanding === null ? '…' : r.outstanding > 0 ? (
          <span className={cn('font-medium', r.bucket === 'OVERDUE' && 'text-destructive')}>{formatCurrency(r.outstanding)}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (r) => {
        const bill = r.billId ? data.billById.get(r.billId) : undefined;
        return (
          <div className="flex items-center justify-end gap-1">
            {isUnpaid(r.bucket) && (
              <Button size="sm" variant="secondary" disabled={!bill} onClick={() => setPaying(r)}>
                <HandCoins /> Record payment
              </Button>
            )}
            <RowActions
              label={`Actions for ${r.unitNumber}`}
              actions={[
                { label: 'View bill', icon: Eye, hidden: !r.billId, disabled: !bill, onSelect: () => bill && setViewing(bill) },
                { label: 'Record payment', icon: HandCoins, hidden: !isUnpaid(r.bucket), disabled: !bill, onSelect: () => setPaying(r) },
                {
                  label: r.ownerUserId ? 'Send reminder' : 'Send reminder (no owner)',
                  icon: Bell,
                  hidden: !isUnpaid(r.bucket),
                  disabled: !r.ownerUserId || r.outstanding === null,
                  onSelect: () => remind(r),
                },
              ]}
            />
          </div>
        );
      },
    },
  ];

  const payingBill = paying?.billId ? data.billById.get(paying.billId) : null;

  return (
    <>
      <PageHeader
        title="Collections"
        description="Who has paid for a billing period, what is still outstanding, and who to follow up."
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv} disabled={!all.length || data.detailsLoading}>
              <Download /> Export CSV
            </Button>
            <Button onClick={() => setRemindAll(true)} disabled={!remindable.length || data.detailsLoading}>
              <Bell /> Remind {remindable.length || ''} unpaid
            </Button>
          </>
        }
      />

      <Section className="mb-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="collections-complex">Complex</Label>
            <Select value={complexId ?? ''} onValueChange={setChosenComplex}>
              <SelectTrigger id="collections-complex">
                <SelectValue placeholder={complexes.isLoading ? 'Loading' : 'Select'} />
              </SelectTrigger>
              <SelectContent>
                {(complexes.data ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <PeriodPicker year={period.year} month={period.month} onChange={setPeriod} />
        </div>
      </Section>

      {!complexId && !complexes.isLoading ? (
        <Section>
          <EmptyState icon={Wallet} title="No housing complex yet" description="Add a complex and bill its units to track collections here." />
        </Section>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <RateCard rate={summary.rate} collected={summary.collected} billed={summary.billed} loading={data.isLoading || data.detailsLoading} />
            <Figure label="Collected" value={formatCurrency(summary.collected)} hint={`${summary.counts.PAID} of ${summary.billedUnits} billed units paid in full`} />
            <Figure
              label="Outstanding"
              value={formatCurrency(summary.outstanding)}
              attention={summary.counts.OVERDUE > 0}
              hint={summary.counts.OVERDUE > 0 ? `${summary.counts.OVERDUE} overdue` : 'Nothing overdue'}
            />
            <Figure
              label="Units to follow up"
              value={summary.unpaidUnits}
              hint={`${summary.counts.PARTIALLY_PAID} part-paid · ${summary.counts.NOT_GENERATED} not billed yet`}
            />
          </div>

          <Section flush title={`${complexName ?? 'Complex'} · ${periodLabel}`} description="Unpaid units are listed first.">
            <Toolbar className="justify-between">
              <div role="group" aria-label="Show" className="inline-flex rounded-md border p-0.5">
                {FILTERS.map((f) => {
                  const count =
                    f.value === 'all' ? summary.units : f.value === 'unpaid' ? summary.unpaidUnits : f.value === 'paid' ? summary.counts.PAID : summary.counts.NOT_GENERATED;
                  return (
                    <button
                      key={f.value}
                      type="button"
                      aria-pressed={filter === f.value}
                      onClick={() => setFilter(f.value)}
                      className={cn(
                        'h-7 rounded-[5px] px-2.5 text-[13px] transition-colors duration-150',
                        filter === f.value ? 'bg-selected font-medium text-foreground' : 'text-subtle hover:text-foreground',
                      )}
                    >
                      {f.label} <span className="text-muted-foreground tabular">{count}</span>
                    </button>
                  );
                })}
              </div>
              <SearchInput value={query} onChange={setQuery} placeholder="Unit, resident or bill number" label="Search collections" />
            </Toolbar>
            <DataTable
              caption={`Collections for ${periodLabel}`}
              columns={columns}
              rows={rows}
              getRowId={(r) => r.unitId}
              loading={data.isLoading}
              error={data.error}
              onRetry={data.refetch}
              empty={{
                icon: Wallet,
                title: all.length ? 'No units match' : 'No units in this complex',
                description: all.length ? 'Try another filter or search.' : 'Add units to the complex first.',
              }}
            />
          </Section>
        </>
      )}

      <RecordPaymentDialog
        bill={payingBill}
        unitLabel={paying ? `Unit ${paying.unitNumber}` : undefined}
        open={!!paying && !!payingBill}
        onOpenChange={(o) => !o && setPaying(null)}
      />

      <ConfirmDialog
        open={remindAll}
        onOpenChange={setRemindAll}
        title={`Send ${remindable.length} payment reminders?`}
        description={`Each owner with an unpaid ${periodLabel} bill gets a notification with the amount outstanding and the due date.`}
        confirmLabel="Send reminders"
        destructive={false}
        pending={remindingAll}
        onConfirm={() => void remindEveryone()}
      />

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent size="xl">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle>Bill for unit {viewing.unitDetails?.number ?? ''}</DialogTitle>
                <div className="mt-1">
                  <BillStatusLine bill={viewing} />
                </div>
              </DialogHeader>
              <DialogBody className="bg-raised/40 py-5">
                <BillDocument bill={viewing} id="collections-bill-document" />
              </DialogBody>
              <DialogFooter className="sm:justify-start">
                <DocumentActions elementId="collections-bill-document" fileName={`Bill-${viewing.billNumber.replace(/\//g, '-')}.pdf`} />
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
