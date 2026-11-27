'use client';

import { ChartColumn } from 'lucide-react';
import { DataTable, type Column } from '@/components/shared/data-table';
import { EmptyState, ErrorState, IdTag, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { formatDateTime, formatNumber, formatPeriod } from '@/lib/format';
import { useResidentDashboard } from '@/features/dashboard/api';
import { useUnitReadings } from './api';
import { calculateUsage, usageSeries, type UsageEntry } from './usage';
import { UsageChart } from './usage-chart';

export function UsagePage() {
  const dashboard = useResidentDashboard();
  const { meter, readings, isLoading, error, refetch } = useUnitReadings(dashboard.data?.unitId);
  const entries = calculateUsage(readings);
  const series = usageSeries(entries);

  const columns: Column<UsageEntry>[] = [
    { key: 'date', header: 'Read on', cell: (e) => formatDateTime(e.readingDate) },
    { key: 'period', header: 'Billing period', cell: (e) => <span className="text-subtle">{formatPeriod(e.readingYear, e.readingMonth)}</span> },
    { key: 'value', header: 'Meter reading', align: 'right', cell: (e) => `${formatNumber(e.readingValue)} kWh` },
    { key: 'usage', header: 'Usage since previous', align: 'right', cell: (e) => (e.usageSinceLast !== undefined ? `${formatNumber(e.usageSinceLast)} kWh` : '—') },
    { key: 'days', header: 'Days', align: 'right', cell: (e) => e.daysSinceLast ?? '—' },
  ];

  const loading = dashboard.isLoading || isLoading;
  return (
    <>
      <PageHeader
        title="Usage"
        description="Your electricity meter readings and the consumption between them."
        actions={meter ? <IdTag title="Meter serial number">{meter.id}</IdTag> : undefined}
      />
      {dashboard.error || error ? (
        <Section>
          <ErrorState error={dashboard.error ?? error} onRetry={refetch} />
        </Section>
      ) : loading ? (
        <Section>
          <LoadingRows rows={6} />
        </Section>
      ) : !dashboard.data?.unitId || !meter ? (
        <Section>
          <EmptyState icon={ChartColumn} title="No meter is linked to your unit" description="Ask your society office to register your unit’s meter." />
        </Section>
      ) : (
        <div className="flex flex-col gap-6">
          <Section title="Monthly usage" description="kWh used between consecutive readings">
            {series.length > 0 ? <UsageChart data={series} height={300} /> : <EmptyState className="py-10" title="Not enough readings yet" description="Usage appears after two readings." />}
          </Section>
          <Section title="Readings" flush>
            <DataTable caption="Meter readings" columns={columns} rows={entries} getRowId={(e) => e.id} empty={{ icon: ChartColumn, title: 'No readings yet' }} />
          </Section>
        </div>
      )}
    </>
  );
}
