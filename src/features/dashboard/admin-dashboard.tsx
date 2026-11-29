'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ErrorState, PageHeader, Section, Stat } from '@/components/shared/page';
import { formatNumber } from '@/lib/format';
import { useSession } from '@/lib/auth/session';
import { useAdminStats } from './api';

const TASKS = [
  { href: '/finance/maintenance/collections', label: 'Follow up collections', hint: 'Unpaid bills, reminders, office payments' },
  { href: '/admin/units', label: 'Add or update units', hint: 'Area and residents drive billing' },
  { href: '/finance/maintenance/charge-heads', label: 'Review charge heads', hint: 'Rates, basis, which units pay' },
  { href: '/finance/maintenance/receipts', label: 'Check receipts', hint: 'Maintenance payments recorded this month' },
  { href: '/finance/maintenance/bill-format', label: 'Bill format and rules', hint: 'Numbering, interest, GST, printed bill' },
];

export function AdminDashboardPage() {
  const session = useSession();
  const { data, isLoading, error, refetch } = useAdminStats();

  return (
    <>
      <PageHeader title="Overview" description={session?.accountRole === 'SUPER_ADMIN' ? 'Platform-wide totals across every society.' : 'Your society at a glance.'} />
      {error ? (
        <Section>
          <ErrorState error={error} title="Could not load the overview" onRetry={refetch} />
        </Section>
      ) : (
        <div className="flex flex-col gap-6 animate-enter">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="User accounts" value={formatNumber(data?.totalUsers)} hint="Admins, staff and residents" href="/admin/users" loading={isLoading} />
            <Stat label="Housing complexes" value={formatNumber(data?.totalComplexes)} href="/admin/complexes" loading={isLoading} />
            <Stat label="Buildings" value={formatNumber(data?.totalBuildings)} href="/admin/buildings" loading={isLoading} />
            <Stat label="Units" value={formatNumber(data?.totalUnits)} href="/admin/units" loading={isLoading} />
          </div>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Section title="Meter readings" description="Readings drive usage charges on the next bill.">
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <p className="text-[13px] text-subtle">Readings in the last 30 days</p>
                  <p className="mt-1.5 text-[28px] leading-8 font-medium tabular">{isLoading ? '…' : formatNumber(data?.metersWithRecentReadings)}</p>
                  <Link href="/admin/readings" className="mt-3 inline-flex items-center gap-1 text-[13px] text-primary hover:underline">
                    All readings <ArrowRight className="size-3.5" />
                  </Link>
                </div>
                <div>
                  <p className="text-[13px] text-subtle">Flagged for review</p>
                  <p className={`mt-1.5 text-[28px] leading-8 font-medium tabular ${(data?.flaggedReadingsCount ?? 0) > 0 ? 'text-destructive' : ''}`}>
                    {isLoading ? '…' : formatNumber(data?.flaggedReadingsCount)}
                  </p>
                  <Link href="/admin/readings?flagged=true" className="mt-3 inline-flex items-center gap-1 text-[13px] text-primary hover:underline">
                    Review flagged <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </div>
              <p className="mt-5 text-xs text-muted-foreground">A reading is flagged when it is lower than the meter’s previous reading.</p>
            </Section>
            <Section title="Common tasks" flush>
              <ul className="divide-y">
                {TASKS.map((t) => (
                  <li key={t.href}>
                    <Link href={t.href} className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-hover">
                      <span className="flex flex-col">
                        <span className="text-sm">{t.label}</span>
                        <span className="text-xs text-muted-foreground">{t.hint}</span>
                      </span>
                      <ArrowRight className="size-4 text-muted-foreground" strokeWidth={1.5} />
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          </div>
        </div>
      )}
    </>
  );
}
