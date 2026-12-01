'use client';

import Link from 'next/link';
import { ArrowRight, Building, BuildingComplex, House, ListChecks, TriangleAlert, Users, Wallet } from 'lucide-react';
import { ErrorState, PageHeader, Section, Stat } from '@/components/shared/page';
import { formatNumber } from '@/lib/format';
import { useSession } from '@/lib/auth/session';
import { useFeatures } from '@/features/society/api';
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
  const { data: features } = useFeatures(!!session);
  const billingOn = features?.BILLING ?? true;
  const flagged = data?.flaggedReadingsCount ?? 0;

  return (
    <>
      <PageHeader
        title="Overview"
        description={
          session?.accountRole === 'SUPER_ADMIN'
            ? 'Platform-wide totals across every society.'
            : `${session?.name ? `Welcome back, ${session.name.split(' ')[0]}. ` : ''}Your society at a glance.`
        }
      />
      {error ? (
        <Section>
          <ErrorState error={error} title="Could not load the overview" onRetry={refetch} />
        </Section>
      ) : (
        <div className="flex flex-col gap-6 animate-enter">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="User accounts" icon={Users} value={formatNumber(data?.totalUsers)} hint="Admins, staff and residents" href="/admin/users" loading={isLoading} />
            <Stat label="Housing complexes" icon={BuildingComplex} value={formatNumber(data?.totalComplexes)} hint="Societies and campuses" href="/admin/complexes" loading={isLoading} />
            <Stat label="Buildings" icon={Building} value={formatNumber(data?.totalBuildings)} hint="Towers and blocks" href="/admin/buildings" loading={isLoading} />
            <Stat label="Units" icon={House} value={formatNumber(data?.totalUnits)} hint="Flats and shops that are billed" href="/admin/units" loading={isLoading} />
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="flex flex-col gap-6">
              <Section title="Meter readings" description="Readings drive usage charges on the next bill.">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border bg-raised/40 p-4">
                    <div className="flex items-center gap-2 text-[13px] text-subtle">
                      <ListChecks className="size-4 text-primary" strokeWidth={1.75} aria-hidden /> Readings in the last 30 days
                    </div>
                    <p className="mt-2 text-[28px] leading-8 font-semibold tracking-tight tabular">{isLoading ? '…' : formatNumber(data?.metersWithRecentReadings)}</p>
                    <Link href="/admin/readings" className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                      All readings <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                  <div className={`rounded-xl border p-4 ${flagged > 0 ? 'border-destructive/25 bg-destructive/5' : 'bg-raised/40'}`}>
                    <div className="flex items-center gap-2 text-[13px] text-subtle">
                      <TriangleAlert className={`size-4 ${flagged > 0 ? 'text-destructive' : 'text-muted-foreground'}`} strokeWidth={1.75} aria-hidden /> Flagged for review
                    </div>
                    <p className={`mt-2 text-[28px] leading-8 font-semibold tracking-tight tabular ${flagged > 0 ? 'text-destructive' : ''}`}>
                      {isLoading ? '…' : formatNumber(data?.flaggedReadingsCount)}
                    </p>
                    <Link href="/admin/readings?flagged=true" className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                      Review flagged <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                </div>
                <p className="mt-4 text-xs text-muted-foreground">A reading is flagged when it is lower than the meter’s previous reading.</p>
              </Section>

              {billingOn && (
                <div className="relative overflow-hidden rounded-xl bg-brand-deep p-6 text-white shadow-card">
                  <div aria-hidden className="absolute inset-0 bg-dots opacity-15" />
                  <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-4">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15" aria-hidden>
                        <Wallet className="size-5" strokeWidth={1.75} />
                      </span>
                      <div>
                        <h2 className="text-base font-semibold">Billing and collections</h2>
                        <p className="mt-1 max-w-md text-[13px] text-white/90">Generate this month’s bills, record office payments and send reminders in the finance portal.</p>
                      </div>
                    </div>
                    <Link
                      href="/finance/maintenance/collections"
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 self-start rounded-lg bg-white px-3.5 text-sm font-semibold text-[#0f4f4a] transition-transform hover:-translate-y-0.5 sm:self-center"
                    >
                      Open collections <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Section title="Common tasks" flush>
              <ul className="divide-y">
                {TASKS.map((t) => (
                  <li key={t.href}>
                    <Link href={t.href} className="group flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-hover">
                      <span className="flex flex-col">
                        <span className="text-sm font-medium">{t.label}</span>
                        <span className="text-xs text-muted-foreground">{t.hint}</span>
                      </span>
                      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" strokeWidth={1.5} />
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
