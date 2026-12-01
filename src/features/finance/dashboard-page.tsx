'use client';

/**
 * Finance dashboard: KPI cards (chosen and ordered in Finance settings → Dashboard) for a day,
 * month or financial year, each compared with the previous period, plus trends, expense mix,
 * receivables ageing and the latest vouchers.
 */
import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency, formatDate, formatNumber } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card, Skeleton } from '@/components/ui/primitives';
import { EmptyState, ErrorState, PageHeader, Section } from '@/components/shared/page';
import { percentChange, Sparkline, TrendChip } from '@/components/shared/sparkline';
import { financeApi, fk, useCan, useFinanceMutation, voucherTypeLabel, type Granularity, type Kpi } from './api';
import { Delta, Gate } from './components';
import { shiftAnchor, todayIso } from './period';
import { TrendChart } from './trend-chart';

const GRANULARITIES: { value: Granularity; label: string }[] = [
  { value: 'DAY', label: 'Day' },
  { value: 'MONTH', label: 'Month' },
  { value: 'YEAR', label: 'Year' },
];

/** Which trend series (if any) a KPI's sparkline draws. Only flows have a per-period series. */
export function kpiSeries(key: string, trend: { revenue: number; expenses: number; net: number }[]): number[] | undefined {
  if (key === 'REVENUE') return trend.map((t) => t.revenue);
  if (key === 'EXPENSES') return trend.map((t) => t.expenses);
  if (key === 'NET_PROFIT') return trend.map((t) => t.net);
  return undefined;
}

function KpiCard({ kpi, previousLabel, series }: { kpi: Kpi; previousLabel: string; series?: number[] }) {
  const show = (v: number | null) => (v === null ? '—' : kpi.format === 'count' ? formatNumber(v, 0) : formatCurrency(v));
  const change = percentChange(kpi.value, kpi.previous);
  const good = change === null || change === 0 || change > 0 === kpi.higherIsBetter;
  return (
    <Card className="flex h-full flex-col px-5 py-4" data-kpi={kpi.key}>
      <p className="text-[13px] font-medium text-subtle">{kpi.label}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <p className={cn('text-[26px] leading-9 font-semibold tracking-tight tabular', kpi.key === 'NET_PROFIT' && kpi.value < 0 && 'text-destructive')}>
          {show(kpi.value)}
        </p>
        {change !== null ? (
          <TrendChip change={change} higherIsBetter={kpi.higherIsBetter} />
        ) : (
          <Delta current={kpi.value} previous={kpi.previous} higherIsBetter={kpi.higherIsBetter} />
        )}
      </div>
      {series && series.some((v) => v !== 0) && (
        <Sparkline values={series} tone={good ? 'primary' : 'danger'} width={240} height={40} className="mt-3 h-10 w-full" />
      )}
      <p className="mt-auto truncate pt-2 text-xs text-muted-foreground">
        {previousLabel}: {show(kpi.previous)}
      </p>
    </Card>
  );
}

function DashboardContent() {
  const { can, module } = useCan();
  const [granularity, setGranularity] = React.useState<Granularity>('MONTH');
  const [anchor, setAnchor] = React.useState(todayIso);
  const q = useQuery({
    queryKey: fk.dashboard(granularity, anchor),
    queryFn: () => financeApi.dashboard(granularity, anchor),
    placeholderData: (prev) => prev,
  });
  const sync = useFinanceMutation({
    mutationFn: financeApi.sync,
    success: (r) => (r.billsPosted + r.billsReposted + r.paymentsPosted + r.billsCancelled === 0 ? 'Books are up to date' : 'Society billing posted to the books'),
    successDescription: (r) => `${r.billsPosted} bills, ${r.paymentsPosted} payments posted${r.billsReposted ? `, ${r.billsReposted} re-posted` : ''}.`,
    error: 'Could not sync society billing',
  });
  const d = q.data;
  const visible = (key: string) => d?.config.widgets.find((w) => w.key === key)?.visible !== false;
  const isCurrent = anchor >= todayIso();
  const maxExpense = Math.max(1, ...(d?.expenseBreakdown.map((e) => e.amount) ?? [1]));
  const aging = d?.receivablesAging;

  return (
    <>
      <PageHeader
        title="Finance dashboard"
        description={d ? `${d.period.label}, compared with ${d.previousPeriod.label}.` : 'Revenue, expenses and dues at a glance.'}
        actions={
          <>
            {can('JOURNAL_POST') && (
              <Button variant="secondary" onClick={() => sync.mutate()} loading={sync.isPending}>
                {!sync.isPending && <RefreshCw />} Sync society billing
              </Button>
            )}
            {can('INVOICE_CREATE') && module('invoicing') && (
              <Button asChild>
                <Link href="/finance/invoices/new">
                  <Plus /> New invoice
                </Link>
              </Button>
            )}
          </>
        }
      />

      <div className="no-print mb-6 flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Period" className="inline-flex h-9 rounded-md border bg-card p-0.5">
          {GRANULARITIES.map((g) => (
            <button
              key={g.value}
              type="button"
              aria-pressed={granularity === g.value}
              onClick={() => {
                setGranularity(g.value);
                setAnchor(todayIso());
              }}
              className={cn('rounded-[5px] px-3 text-[13px] transition-colors duration-150', granularity === g.value ? 'bg-selected font-medium' : 'text-subtle hover:text-foreground')}
            >
              {g.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" aria-label="Previous period" onClick={() => setAnchor((a) => shiftAnchor(a, granularity, -1))}>
            <ChevronLeft />
          </Button>
          <span className="min-w-36 text-center text-sm font-medium tabular" aria-live="polite">
            {d?.period.label ?? '…'}
          </span>
          <Button variant="ghost" size="icon-sm" aria-label="Next period" disabled={isCurrent} onClick={() => setAnchor((a) => shiftAnchor(a, granularity, 1))}>
            <ChevronRight />
          </Button>
        </div>
        {!isCurrent && (
          <Button variant="link" size="sm" onClick={() => setAnchor(todayIso())}>
            Back to today
          </Button>
        )}
      </div>

      {q.error ? (
        <Section>
          <ErrorState error={q.error} onRetry={q.refetch} />
        </Section>
      ) : !d ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Card key={i} className="px-5 py-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="mt-3 h-8 w-32" />
            </Card>
          ))}
        </div>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key figures">
            {d.kpis.map((k) => (
              <KpiCard key={k.key} kpi={k} previousLabel={d.previousPeriod.label} series={kpiSeries(k.key, d.trend)} />
            ))}
          </div>

          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <div className="flex flex-col gap-6">
              {visible('TREND') && (
                <Section title="Revenue and expenses" description={granularity === 'DAY' ? 'Last 14 days' : granularity === 'MONTH' ? 'Last 12 months' : 'Last 5 financial years'}>
                  {d.trend.every((t) => t.revenue === 0 && t.expenses === 0) ? (
                    <EmptyState title="No income or expenses yet" description="Issue an invoice, record an expense or sync society billing to see trends." />
                  ) : (
                    <TrendChart data={d.trend} />
                  )}
                </Section>
              )}
              {visible('RECENT_VOUCHERS') && (
                <Section
                  flush
                  title="Latest vouchers"
                  actions={
                    can('REPORTS_VIEW') && (
                      <Link href="/finance/vouchers" className="text-[13px] text-primary hover:underline">
                        Day book
                      </Link>
                    )
                  }
                >
                  {d.recentVouchers.length === 0 ? (
                    <EmptyState title="No vouchers yet" />
                  ) : (
                    <ul className="divide-y">
                      {d.recentVouchers.map((v) => (
                        <li key={v.id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                          <div className="min-w-0">
                            <p className="truncate">{v.narration ?? voucherTypeLabel(v.type)}</p>
                            <p className="text-xs text-muted-foreground">
                              <span className="font-mono">{v.number}</span> · {voucherTypeLabel(v.type)} · {formatDate(v.date)}
                            </p>
                          </div>
                          <span className="shrink-0 tabular">{formatCurrency(v.amount)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Section>
              )}
            </div>
            <div className="flex flex-col gap-6">
              {visible('EXPENSE_BREAKDOWN') && (
                <Section title="Where the money went" description={d.period.label}>
                  {d.expenseBreakdown.length === 0 ? (
                    <p className="text-[13px] text-muted-foreground">No expenses in this period.</p>
                  ) : (
                    <ul className="flex flex-col gap-3" aria-label="Expenses by category">
                      {d.expenseBreakdown.map((e) => (
                        <li key={e.id ?? e.name}>
                          <div className="flex items-baseline justify-between gap-3 text-[13px]">
                            <span className="truncate">{e.name}</span>
                            <span className="flex items-baseline gap-2">
                              <Delta current={e.amount} previous={e.previous} higherIsBetter={false} />
                              <span className="tabular">{formatCurrency(e.amount)}</span>
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-raised">
                            <div className="h-full rounded-full bg-foreground/25" style={{ width: `${Math.max(2, (e.amount / maxExpense) * 100)}%` }} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Section>
              )}
              {visible('RECEIVABLES_AGING') && aging && (
                <Section
                  title="Receivables by age"
                  description="Unpaid invoices, by days past due"
                  actions={
                    <Link href="/finance/receivables" className="text-[13px] text-primary hover:underline">
                      Details
                    </Link>
                  }
                >
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
                    {[
                      ['Not yet due', aging.notDue],
                      ['1–30 days', aging.d1to30],
                      ['31–60 days', aging.d31to60],
                      ['61–90 days', aging.d61to90],
                      ['Over 90 days', aging.over90],
                      ['Total', aging.total],
                    ].map(([label, value]) => (
                      <div key={label as string} className={cn('flex flex-col', label === 'Total' && 'font-medium')}>
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd className={cn('tabular', label === 'Over 90 days' && (value as number) > 0 && 'text-destructive')}>{formatCurrency(value as number)}</dd>
                      </div>
                    ))}
                  </dl>
                </Section>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}

export function FinanceDashboardPage() {
  return (
    <Gate permission="FINANCE_VIEW">
      <DashboardContent />
    </Gate>
  );
}
