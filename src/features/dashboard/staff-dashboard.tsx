'use client';

import Link from 'next/link';
import { ArrowRight, CalendarClock, ClipboardCheck, PencilLine, Route, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorState, PageHeader, Section, Stat } from '@/components/shared/page';
import { formatNumber } from '@/lib/format';
import { useStaffStats } from './api';

const NEXT = [
  { href: '/staff/collections', label: 'Collections', hint: 'Record office payments and send reminders' },
  { href: '/staff/view-readings?flagged=true', label: 'Review flagged readings', hint: 'Readings lower than the previous one' },
  { href: '/staff/generate-bills', label: 'Generate bills', hint: 'For a unit, a building or a whole complex' },
  { href: '/staff/monthly-bill-generation', label: 'Monthly bill run', hint: 'All billable units in a complex at once' },
  { href: '/staff/support', label: 'Support tickets', hint: 'Resident requests waiting for a reply' },
];

export function StaffDashboardPage() {
  const { data, isLoading, error, refetch } = useStaffStats();
  return (
    <>
      <PageHeader
        title="Overview"
        description="Today’s meter-reading work."
        actions={
          <>
            <Button variant="secondary" asChild>
              <Link href="/staff/enter-reading">
                <PencilLine /> Enter one reading
              </Link>
            </Button>
            <Button asChild>
              <Link href="/staff/reading-round">
                <Route /> Start reading round
              </Link>
            </Button>
          </>
        }
      />
      {error ? (
        <Section>
          <ErrorState error={error} title="Could not load the overview" onRetry={refetch} />
        </Section>
      ) : (
        <div className="flex flex-col gap-6 animate-enter">
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Readings due" icon={CalendarClock} value={formatNumber(data?.readingsDue)} hint="Estimate for this period" loading={isLoading} href="/staff/reading-round" />
            <Stat label="Entered today" icon={ClipboardCheck} hint="Saved since midnight" value={formatNumber(data?.readingsEnteredToday)} loading={isLoading} href="/staff/view-readings" />
            <Stat
              label="Flagged readings"
              icon={TriangleAlert}
              value={formatNumber(data?.flaggedReadings)}
              hint="Lower than the previous reading"
              tone={(data?.flaggedReadings ?? 0) > 0 ? 'attention' : 'default'}
              loading={isLoading}
              href="/staff/view-readings?flagged=true"
            />
          </div>
          <Section title="Next steps" flush className="max-w-3xl">
            <ul className="divide-y">
              {NEXT.map((t) => (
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
      )}
    </>
  );
}
