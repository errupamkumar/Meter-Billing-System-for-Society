'use client';

import Link from 'next/link';
import { ArrowRight, CreditCard, Gauge, ReceiptIndianRupee, TriangleExclamationPoint, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingRows, PageHeader, Section, Stat } from '@/components/shared/page';
import { percentChange } from '@/components/shared/sparkline';
import { BILL_STATUS, PAYABLE_BILL_STATUSES, StatusBadge } from '@/components/shared/status';
import { formatCurrency, formatDate, formatNumber, formatPeriod, toNumber } from '@/lib/format';
import { payHref, useMyBills } from '@/features/billing/api';
import { useUnitReadings } from '@/features/readings/api';
import { calculateUsage, usageSeries } from '@/features/readings/usage';
import { UsageChart } from '@/features/readings/usage-chart';
import { useResidentDashboard } from './api';

export function ResidentDashboardPage() {
  const { data: d, isLoading, error, refetch } = useResidentDashboard();
  const bills = useMyBills();
  const readings = useUnitReadings(d?.unitId);
  const series = usageSeries(calculateUsage(readings.readings)).slice(-12);

  if (error) {
    return (
      <>
        <PageHeader title="Overview" />
        <Section>
          <ErrorState error={error} title="Could not load your overview" onRetry={refetch} />
        </Section>
      </>
    );
  }

  const status = d?.currentBillStatus ?? null;
  const payable = !!status && PAYABLE_BILL_STATUSES.includes(status) && !!d?.currentBillId;
  const amount = toNumber(d?.currentBillAmountDue);
  const recentBills = [...(bills.data ?? [])].sort((a, b) => b.billYear - a.billYear || b.billMonth - a.billMonth).slice(0, 4);
  // Real history only: bill amounts (oldest first) and monthly usage drive the sparklines and trend chips.
  const billHistory = [...(bills.data ?? [])]
    .sort((a, b) => a.billYear - b.billYear || a.billMonth - b.billMonth)
    .slice(-6)
    .map((b) => toNumber(b.amountDue) ?? 0);
  const usageValues = series.map((s) => s.usage);
  const usageTrend = usageValues.length > 1 ? percentChange(usageValues[usageValues.length - 1], usageValues[usageValues.length - 2]) : null;

  return (
    <>
      <PageHeader
        title={d?.unitNumber ? `Unit ${d.unitNumber}` : 'Overview'}
        description={d?.unitNumber ? [d.buildingName, d.complexName].filter(Boolean).join(' · ') : isLoading ? undefined : 'No unit is linked to your account yet.'}
        actions={
          payable && amount !== null ? (
            <Button asChild>
              <Link href={payHref({ id: d!.currentBillId!, amountDue: amount })}>
                <CreditCard /> Pay {formatCurrency(amount)}
              </Link>
            </Button>
          ) : undefined
        }
      />

      {status === 'OVERDUE' && (
        <div role="alert" className="mb-6 flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
          <TriangleExclamationPoint className="mt-0.5 size-4 shrink-0 text-destructive" strokeWidth={1.5} />
          <div className="text-[13px]">
            <p className="font-medium text-destructive">Your latest bill is overdue</p>
            <p className="text-subtle">Pay soon to avoid further late charges.</p>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-6 animate-enter">
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat
            label="Current bill"
            icon={ReceiptIndianRupee}
            series={billHistory}
            loading={isLoading}
            value={amount !== null ? formatCurrency(amount) : '—'}
            hint={
              status ? (
                <span className="flex items-center gap-2">
                  <StatusBadge map={BILL_STATUS} value={status} /> due {formatDate(d?.currentBillDueDate)}
                </span>
              ) : (
                'No bill yet'
              )
            }
          />
          <Stat
            label="Latest meter reading"
            icon={Gauge}
            loading={isLoading}
            value={toNumber(d?.currentReadingValue) !== null ? `${formatNumber(d?.currentReadingValue)} kWh` : '—'}
            hint={d?.currentReadingDate ? `Read on ${formatDate(d.currentReadingDate)}` : 'No reading yet'}
          />
          <Stat
            label="Last month’s usage"
            icon={Zap}
            series={usageValues}
            trend={usageTrend !== null ? { change: usageTrend, higherIsBetter: false } : undefined}
            loading={isLoading}
            value={toNumber(d?.lastMonthUsageKwh) !== null ? `${formatNumber(d?.lastMonthUsageKwh)} kWh` : '—'}
            hint="Previous billing cycle"
          />
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Section
            title="Electricity usage"
            description="Consumption between monthly readings"
            actions={
              <Link href="/user/history" className="inline-flex items-center gap-1 text-[13px] text-primary hover:underline">
                Details <ArrowRight className="size-3.5" />
              </Link>
            }
          >
            {readings.isLoading ? (
              <LoadingRows rows={5} className="p-0" />
            ) : series.length > 0 ? (
              <UsageChart data={series} />
            ) : (
              <EmptyState className="py-10" title="Not enough readings yet" description="Usage appears after two monthly readings." />
            )}
          </Section>

          <Section
            title="Recent bills"
            flush
            actions={
              <Link href="/user/bills" className="inline-flex items-center gap-1 text-[13px] text-primary hover:underline">
                All bills <ArrowRight className="size-3.5" />
              </Link>
            }
          >
            {bills.isLoading ? (
              <LoadingRows rows={3} />
            ) : recentBills.length === 0 ? (
              <EmptyState className="py-10" title="No bills yet" />
            ) : (
              <ul className="divide-y">
                {recentBills.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <span className="flex flex-col">
                      <span className="text-sm">{formatPeriod(b.billYear, b.billMonth)}</span>
                      <span className="text-xs text-muted-foreground tabular">{formatCurrency(b.amountDue)}</span>
                    </span>
                    <StatusBadge map={BILL_STATUS} value={b.status} />
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
