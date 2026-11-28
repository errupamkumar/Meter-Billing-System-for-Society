'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { ListChecks, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge, Label } from '@/components/ui/primitives';
import { Switch } from '@/components/ui/toggles';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DataTable, Pagination, Toolbar, type Column } from '@/components/shared/data-table';
import { IdTag, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { cn } from '@/lib/utils';
import { formatDateTime, formatNumber, formatPeriod } from '@/lib/format';
import type { MeterReading } from '@/types/api';
import { meterTypeLabel, useMeters } from '@/features/meters/api';
import { readingsApi, useReadingSearch, type ReadingSearch } from './api';
import { ExportCsvButton, EXPORT_LIMIT } from '@/components/shared/export-button';
import { csvFileName } from '@/lib/csv';

const ALL = 'all';

function ReadingsContent() {
  const params = useSearchParams();
  const meters = useMeters();
  const [page, setPage] = React.useState(0);
  const [meterId, setMeterIdRaw] = React.useState(ALL);
  const [from, setFromRaw] = React.useState('');
  const [to, setToRaw] = React.useState('');
  // v1 dashboards linked to ?flagged=true but the page ignored it; it now opens filtered.
  const [flagged, setFlaggedRaw] = React.useState(params.get('flagged') === 'true');
  // Every filter change returns to the first page.
  const resetting = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(0);
  };
  const setMeterId = resetting(setMeterIdRaw);
  const setFrom = resetting(setFromRaw);
  const setTo = resetting(setToRaw);
  const setFlagged = resetting(setFlaggedRaw);

  const filters: Omit<ReadingSearch, 'page' | 'size'> = {
    meterId: meterId === ALL ? undefined : meterId,
    startDate: from ? `${from}T00:00:00` : undefined,
    endDate: to ? `${to}T23:59:59` : undefined,
    flagged: flagged ? true : undefined,
  };
  const query = useReadingSearch({ ...filters, page, size: 10 });
  const filtered = meterId !== ALL || !!from || !!to || flagged;

  const columns: Column<MeterReading>[] = [
    {
      key: 'location',
      header: 'Meter',
      cell: (r) => (
        <div className="flex flex-col">
          <span>{r.meterLocationDescription ?? r.meterId}</span>
          <span className="text-xs text-muted-foreground">{meterTypeLabel(r.meterType)}</span>
        </div>
      ),
    },
    { key: 'id', header: 'Meter ID', cell: (r) => <IdTag>{r.meterId}</IdTag> },
    { key: 'value', header: 'Reading', align: 'right', cell: (r) => <span className="font-medium">{formatNumber(r.readingValue)} kWh</span> },
    { key: 'date', header: 'Read on', cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.readingDate)}</span> },
    { key: 'period', header: 'Period', cell: (r) => <span className="text-subtle">{formatPeriod(r.readingYear, r.readingMonth)}</span> },
    { key: 'by', header: 'Entered by', cell: (r) => <span className="text-subtle">{r.enteredByUserName ?? '—'}</span> },
    { key: 'status', header: 'Status', cell: (r) => (r.flagged ? <Badge tone="danger">Flagged</Badge> : <Badge tone="neutral">Normal</Badge>) },
    { key: 'notes', header: 'Notes', cell: (r) => <span className="block max-w-56 truncate text-xs text-muted-foreground">{r.notes || '—'}</span> },
  ];

  return (
    <Section flush>
      <Toolbar className="sm:items-end">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="r-meter">Meter</Label>
          <Select value={meterId} onValueChange={setMeterId}>
            <SelectTrigger id="r-meter" className="sm:w-72">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All meters</SelectItem>
              {(meters.data ?? []).map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.locationDescription} · {m.id}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="r-from">From</Label>
          <Input id="r-from" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="sm:w-40" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="r-to">To</Label>
          <Input id="r-to" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="sm:w-40" />
        </div>
        <div className="flex h-9 items-center gap-2">
          <Switch id="r-flagged" checked={flagged} onCheckedChange={setFlagged} />
          <Label htmlFor="r-flagged" className="font-normal">
            Flagged only
          </Label>
        </div>
        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setMeterId(ALL);
              setFrom('');
              setTo('');
              setFlagged(false);
            }}
          >
            <X /> Clear
          </Button>
        )}
        <span className="text-[13px] text-muted-foreground sm:ml-auto tabular">{query.data?.totalElements ?? 0} readings</span>
        <ExportCsvButton<MeterReading>
          noun="readings"
          fileName={csvFileName('readings', flagged ? 'flagged' : undefined, from || undefined, to || undefined)}
          disabled={!query.data?.totalElements}
          fetchRows={async () => {
            const all = await readingsApi.search({ ...filters, page: 0, size: EXPORT_LIMIT });
            return { rows: all.content, total: all.totalElements };
          }}
          columns={[
            { header: 'Meter ID', value: (r) => r.meterId },
            { header: 'Meter', value: (r) => r.meterLocationDescription },
            { header: 'Reading (kWh)', value: (r) => Number(r.readingValue) },
            { header: 'Read on', value: (r) => r.readingDate },
            { header: 'Period', value: (r) => formatPeriod(r.readingYear, r.readingMonth) },
            { header: 'Entered by', value: (r) => r.enteredByUserName },
            { header: 'Flagged', value: (r) => (r.flagged ? 'Yes' : 'No') },
            { header: 'Notes', value: (r) => r.notes },
          ]}
        />
      </Toolbar>
      <DataTable
        caption="Meter readings"
        columns={columns}
        rows={query.data?.content}
        getRowId={(r) => r.id}
        loading={query.isLoading}
        error={query.error}
        onRetry={query.refetch}
        rowClassName={(r) => cn(r.flagged && 'bg-destructive/[0.04]')}
        empty={{ icon: ListChecks, title: filtered ? 'No readings match these filters' : 'No readings yet' }}
      />
      <Pagination page={page} totalPages={query.data?.totalPages ?? 0} totalElements={query.data?.totalElements} onPageChange={setPage} disabled={query.isFetching} />
    </Section>
  );
}

export function ReadingsPage() {
  return (
    <>
      <PageHeader title="Readings" description="Every reading entered, newest first. Flagged readings are lower than the meter’s previous reading." />
      <React.Suspense fallback={<Section><LoadingRows /></Section>}>
        <ReadingsContent />
      </React.Suspense>
    </>
  );
}
