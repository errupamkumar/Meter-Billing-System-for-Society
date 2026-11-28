'use client';

/**
 * Periodic reports: the daily / monthly / yearly summary, the expense report and the invoice
 * report, each with a comparison to the previous period and CSV export.
 */
import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/primitives';
import { ErrorState, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { csvFileName, downloadCsv, toCsv } from '@/lib/csv';
import { formatCurrency, formatDate, formatNumber } from '@/lib/format';
import { financeApi, fk, useFinanceSettings, type Bucket, type Granularity, type NamedAmount } from './api';
import { Amount, Delta, Gate, PeriodBar } from './components';
import { INVOICE_STATUS } from './invoices-page';
import { presetRange, type PresetKey } from './period';
import { TrendChart } from './trend-chart';

function GranularityToggle({ value, onChange }: { value: Granularity; onChange: (g: Granularity) => void }) {
  return (
    <div role="group" aria-label="Group by" className="inline-flex h-9 self-end rounded-md border bg-card p-0.5">
      {(['DAY', 'MONTH', 'YEAR'] as const).map((g) => (
        <button
          key={g}
          type="button"
          aria-pressed={value === g}
          onClick={() => onChange(g)}
          className={cn('rounded-[5px] px-3 text-[13px] transition-colors duration-150', value === g ? 'bg-selected font-medium' : 'text-subtle hover:text-foreground')}
        >
          {g === 'DAY' ? 'Daily' : g === 'MONTH' ? 'Monthly' : 'Yearly'}
        </button>
      ))}
    </div>
  );
}

function Figure({ label, value, previous, higherIsBetter = true, money = true }: { label: string; value: number; previous?: number | null; higherIsBetter?: boolean; money?: boolean }) {
  return (
    <Card className="px-5 py-4">
      <p className="text-[13px] text-subtle">{label}</p>
      <p className={cn('mt-1.5 text-2xl font-medium tabular', money && value < 0 && 'text-destructive')}>{money ? formatCurrency(value) : formatNumber(value, 0)}</p>
      {previous !== undefined && previous !== null && (
        <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          <Delta current={value} previous={previous} higherIsBetter={higherIsBetter} /> previous {money ? formatCurrency(previous) : formatNumber(previous, 0)}
        </p>
      )}
    </Card>
  );
}

// ------------------------------------------------------------------ daily / monthly / yearly
function PeriodicContent() {
  const settings = useFinanceSettings();
  const [preset, setPreset] = React.useState<PresetKey>('thisFy');
  const [range, setRange] = React.useState(() => presetRange('thisFy'));
  const [granularity, setGranularity] = React.useState<Granularity>('MONTH');
  const q = useQuery({ queryKey: fk.report('periodic', { ...range, granularity }), queryFn: () => financeApi.periodic(range.from, range.to, granularity), placeholderData: (p) => p });
  const d = q.data;
  const exportCsv = () =>
    d &&
    downloadCsv(
      csvFileName('summary', granularity.toLowerCase(), range.from, range.to),
      toCsv([...d.buckets, d.total], [
        { header: 'Period', value: (b: Bucket) => b.label },
        { header: 'From', value: (b) => b.from },
        { header: 'To', value: (b) => b.to },
        { header: 'Income', value: (b) => b.income },
        { header: 'Expenses', value: (b) => b.expenses },
        { header: 'Net', value: (b) => b.net },
        { header: 'Money in', value: (b) => b.cashIn },
        { header: 'Money out', value: (b) => b.cashOut },
        { header: 'Invoices and bills', value: (b) => b.salesVouchers },
      ]),
    );
  return (
    <>
      <PageHeader title="Daily, monthly and yearly reports" description="Income, expenses, net result and money in and out, period by period." />
      <PeriodBar
        range={range}
        onRange={setRange}
        preset={preset}
        onPreset={setPreset}
        fyStartMonth={settings.data?.fyStartMonth}
        actions={
          <>
            <GranularityToggle value={granularity} onChange={setGranularity} />
            <Button variant="secondary" onClick={exportCsv} disabled={!d}>
              Export CSV
            </Button>
          </>
        }
      />
      {q.error ? (
        <Section><ErrorState error={q.error} onRetry={q.refetch} /></Section>
      ) : !d ? (
        <Section><LoadingRows rows={8} /></Section>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Figure label="Income" value={d.total.income} />
            <Figure label="Expenses" value={d.total.expenses} />
            <Figure label="Net result" value={d.total.net} />
            <Figure label="Invoices and bills raised" value={d.total.salesVouchers} money={false} />
          </div>
          {d.buckets.length > 1 && d.buckets.length <= 40 && (
            <Section className="mb-6" title="Income and expenses">
              <TrendChart data={d.buckets.map((b) => ({ label: b.label, revenue: b.income, expenses: b.expenses }))} />
            </Section>
          )}
          <Section flush title={d.period.label}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm" aria-label="Periodic summary">
                <thead className="bg-raised/60 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-5 py-2 font-normal">Period</th>
                    <th className="px-3 py-2 text-right font-normal">Income</th>
                    <th className="px-3 py-2 text-right font-normal">Expenses</th>
                    <th className="px-3 py-2 text-right font-normal">Net</th>
                    <th className="px-3 py-2 text-right font-normal">Change</th>
                    <th className="px-3 py-2 text-right font-normal">Money in</th>
                    <th className="px-5 py-2 text-right font-normal">Money out</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {d.buckets.map((b, i) => (
                    <tr key={b.key}>
                      <td className="px-5 py-2">{b.label}</td>
                      <td className="px-3 py-2 text-right"><Amount value={b.income} /></td>
                      <td className="px-3 py-2 text-right"><Amount value={b.expenses} /></td>
                      <td className="px-3 py-2 text-right"><Amount value={b.net} signed /></td>
                      <td className="px-3 py-2 text-right">{i > 0 && <Delta current={b.net} previous={d.buckets[i - 1].net} />}</td>
                      <td className="px-3 py-2 text-right"><Amount value={b.cashIn} /></td>
                      <td className="px-5 py-2 text-right"><Amount value={b.cashOut} /></td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t font-medium">
                  <tr>
                    <td className="px-5 py-3">Total</td>
                    <td className="px-3 py-3 text-right"><Amount value={d.total.income} /></td>
                    <td className="px-3 py-3 text-right"><Amount value={d.total.expenses} /></td>
                    <td className="px-3 py-3 text-right"><Amount value={d.total.net} signed /></td>
                    <td />
                    <td className="px-3 py-3 text-right"><Amount value={d.total.cashIn} /></td>
                    <td className="px-5 py-3 text-right"><Amount value={d.total.cashOut} /></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Section>
        </>
      )}
    </>
  );
}

// ------------------------------------------------------------------ expense report
function NamedTable({ title, rows, compare, nameHeader, higherIsBetter = false, countHeader }: { title: string; rows: NamedAmount[]; compare: boolean; nameHeader: string; higherIsBetter?: boolean; countHeader?: string }) {
  const total = rows.reduce((s, r) => s + r.amount, 0) || 1;
  return (
    <Section flush title={title}>
      <table className="w-full text-sm" aria-label={title}>
        <thead className="bg-raised/60 text-left text-xs text-muted-foreground">
          <tr>
            <th className="px-5 py-2 font-normal">{nameHeader}</th>
            {countHeader && <th className="px-3 py-2 text-right font-normal">{countHeader}</th>}
            {compare && <th className="px-3 py-2 text-right font-normal">Previous</th>}
            <th className="px-3 py-2 text-right font-normal">Amount</th>
            <th className="w-20 px-5 py-2 text-right font-normal">Share</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((r) => (
            <tr key={r.id ?? r.name}>
              <td className="px-5 py-2">{r.name}</td>
              {countHeader && <td className="px-3 py-2 text-right tabular">{r.count}</td>}
              {compare && (
                <td className="px-3 py-2 text-right">
                  <span className="inline-flex items-center gap-2">
                    {r.previous !== null && <Delta current={r.amount} previous={r.previous} higherIsBetter={higherIsBetter} />}
                    <Amount value={r.previous} muted />
                  </span>
                </td>
              )}
              <td className="px-3 py-2 text-right"><Amount value={r.amount} /></td>
              <td className="px-5 py-2 text-right text-subtle tabular">{formatNumber((r.amount / total) * 100, 1)}%</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={5} className="px-5 py-3 text-[13px] text-muted-foreground">
                Nothing in this period
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </Section>
  );
}

function ExpenseReportContent() {
  const settings = useFinanceSettings();
  const [preset, setPreset] = React.useState<PresetKey>('thisMonth');
  const [range, setRange] = React.useState(() => presetRange('thisMonth'));
  const [compare, setCompare] = React.useState(true);
  const [granularity, setGranularity] = React.useState<Granularity>('DAY');
  const q = useQuery({ queryKey: fk.report('expenses', { ...range, compare, granularity }), queryFn: () => financeApi.expenseReport(range.from, range.to, compare, granularity), placeholderData: (p) => p });
  const d = q.data;
  const exportCsv = () =>
    d &&
    downloadCsv(
      csvFileName('expense-report', range.from, range.to),
      toCsv(d.expenses, [
        { header: 'Number', value: (e) => e.number },
        { header: 'Date', value: (e) => e.date },
        { header: 'Category', value: (e) => e.accountName },
        { header: 'Description', value: (e) => e.description },
        { header: 'Vendor', value: (e) => e.vendorName },
        { header: 'Amount', value: (e) => e.amount },
        { header: 'GST', value: (e) => e.taxAmount },
        { header: 'Total', value: (e) => e.total },
        { header: 'Status', value: (e) => e.status },
      ]),
    );
  return (
    <>
      <PageHeader title="Expense report" description="Spending by category and vendor, against the previous period." />
      <PeriodBar
        range={range}
        onRange={setRange}
        preset={preset}
        onPreset={setPreset}
        compare={compare}
        onCompare={setCompare}
        fyStartMonth={settings.data?.fyStartMonth}
        actions={
          <>
            <GranularityToggle value={granularity} onChange={setGranularity} />
            <Button variant="secondary" onClick={exportCsv} disabled={!d}>
              Export CSV
            </Button>
          </>
        }
      />
      {q.error ? (
        <Section><ErrorState error={q.error} onRetry={q.refetch} /></Section>
      ) : !d ? (
        <Section><LoadingRows rows={8} /></Section>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <Figure label="Total expenses" value={d.total} previous={d.previousTotal} higherIsBetter={false} />
            <Figure label="Expense entries" value={d.expenses.length} money={false} />
            <Figure label="Largest category" value={d.byCategory[0]?.amount ?? 0} />
          </div>
          {d.series.length > 1 && d.series.length <= 40 && (
            <Section className="mb-6" title="Spending over time">
              <TrendChart data={d.series.map((b) => ({ label: b.label, revenue: 0, expenses: b.expenses }))} height={220} expensesOnly />
            </Section>
          )}
          <div className="grid items-start gap-6 xl:grid-cols-2">
            <NamedTable title="By category" rows={d.byCategory} compare={compare} nameHeader="Category" />
            <NamedTable title="By vendor" rows={d.byVendor} compare={false} nameHeader="Vendor" countHeader="Bills" />
          </div>
        </>
      )}
    </>
  );
}

// ------------------------------------------------------------------ invoice report
function InvoiceReportContent() {
  const settings = useFinanceSettings();
  const [preset, setPreset] = React.useState<PresetKey>('thisFy');
  const [range, setRange] = React.useState(() => presetRange('thisFy'));
  const [compare, setCompare] = React.useState(true);
  const q = useQuery({ queryKey: fk.report('invoices', { ...range, compare }), queryFn: () => financeApi.invoiceReport(range.from, range.to, compare), placeholderData: (p) => p });
  const d = q.data;
  const exportCsv = () =>
    d &&
    downloadCsv(
      csvFileName('invoice-report', range.from, range.to),
      toCsv(d.invoices, [
        { header: 'Invoice', value: (i) => i.number },
        { header: 'Date', value: (i) => i.date },
        { header: 'Customer', value: (i) => i.party.name },
        { header: 'Taxable value', value: (i) => i.subtotal },
        { header: 'GST', value: (i) => i.taxTotal },
        { header: 'Total', value: (i) => i.total },
        { header: 'Received', value: (i) => i.amountPaid },
        { header: 'Balance', value: (i) => i.balance },
        { header: 'Status', value: (i) => (i.overdue ? 'Overdue' : INVOICE_STATUS[i.status].label) },
      ]),
    );
  return (
    <>
      <PageHeader title="Invoice report" description="What was invoiced, received and is still owed, by status and customer." />
      <PeriodBar
        range={range}
        onRange={setRange}
        preset={preset}
        onPreset={setPreset}
        compare={compare}
        onCompare={setCompare}
        fyStartMonth={settings.data?.fyStartMonth}
        actions={
          <Button variant="secondary" onClick={exportCsv} disabled={!d}>
            Export CSV
          </Button>
        }
      />
      {q.error ? (
        <Section><ErrorState error={q.error} onRetry={q.refetch} /></Section>
      ) : !d ? (
        <Section><LoadingRows rows={8} /></Section>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Figure label="Invoices issued" value={d.count} previous={compare ? d.previousCount : undefined} money={false} />
            <Figure label="Invoiced" value={d.invoiced} previous={d.previousInvoiced} />
            <Figure label="Received" value={d.received} />
            <Figure label="Still owed" value={d.outstanding} higherIsBetter={false} />
          </div>
          <div className="mb-6 grid items-start gap-6 xl:grid-cols-2">
            <NamedTable title="By status" rows={d.byStatus.map((s) => ({ ...s, name: INVOICE_STATUS[s.name as keyof typeof INVOICE_STATUS]?.label ?? s.name }))} compare={false} nameHeader="Status" countHeader="Invoices" higherIsBetter />
            <NamedTable title="By customer" rows={d.byCustomer.map((c) => ({ ...c, previous: null }))} compare={false} nameHeader="Customer" countHeader="Invoices" higherIsBetter />
          </div>
          <Section flush title="Invoices">
            <table className="w-full text-sm" aria-label="Invoices in the period">
              <thead className="bg-raised/60 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-5 py-2 font-normal">Invoice</th>
                  <th className="px-3 py-2 font-normal">Customer</th>
                  <th className="px-3 py-2 font-normal">Date</th>
                  <th className="px-3 py-2 text-right font-normal">Total</th>
                  <th className="px-5 py-2 text-right font-normal">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {d.invoices.map((i) => (
                  <tr key={i.id}>
                    <td className="px-5 py-2">
                      <Link href={`/finance/invoices/${i.id}`} className="font-mono text-[13px] hover:underline">
                        {i.number}
                      </Link>
                    </td>
                    <td className="px-3 py-2">{i.party.name}</td>
                    <td className="px-3 py-2">{formatDate(i.date)}</td>
                    <td className="px-3 py-2 text-right"><Amount value={i.total} /></td>
                    <td className="px-5 py-2 text-right">{i.balance > 0 ? <Amount value={i.balance} /> : <span className="text-muted-foreground">—</span>}</td>
                  </tr>
                ))}
                {d.invoices.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-3 text-[13px] text-muted-foreground">
                      No invoices issued in this period
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Section>
        </>
      )}
    </>
  );
}

export function PeriodicReportPage() {
  return (
    <Gate permission="REPORTS_VIEW" module="reports">
      <PeriodicContent />
    </Gate>
  );
}

export function ExpenseReportPage() {
  return (
    <Gate permission="REPORTS_VIEW" module="reports">
      <ExpenseReportContent />
    </Gate>
  );
}

export function InvoiceReportPage() {
  return (
    <Gate permission="REPORTS_VIEW" module="reports">
      <InvoiceReportContent />
    </Gate>
  );
}
