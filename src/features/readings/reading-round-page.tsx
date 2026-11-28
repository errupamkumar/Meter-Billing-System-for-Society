'use client';

/**
 * Reading round: enter a building's readings in route order, one after another, without leaving
 * the page. Field-reading practice (route-ordered lists, validation in the moment, explicit
 * exceptions) from utility meter-reading tools; see docs/MARKET-RESEARCH.md.
 * Each reading is saved with the existing POST /api/meters/{id}/readings: rules are unchanged.
 */
import * as React from 'react';
import { CircleCheck, Gauge, TriangleExclamationPoint } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, Label } from '@/components/ui/primitives';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EmptyState, ErrorState, IdTag, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { formatDate, formatNumber, formatPeriod, toIsoDateTime } from '@/lib/format';
import { keys, useAppMutation } from '@/lib/query';
import type { Meter } from '@/types/api';
import { metersApi, meterOwnerLabel, useMeters } from '@/features/meters/api';
import { checkReading, isReadInPeriod, lastValue, routeGroup, routeOrder } from './round';

const ALL = '__all__';
type Saved = { value: number; usage: number | null; flagged: boolean };

export function ReadingRoundPage() {
  const meters = useMeters();
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  const [group, setGroup] = React.useState(ALL);
  const [show, setShow] = React.useState<'pending' | 'all'>('pending');
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [confirmLow, setConfirmLow] = React.useState<Set<string>>(new Set());
  const [saved, setSaved] = React.useState<Record<string, Saved>>({});
  const [savingId, setSavingId] = React.useState<string | null>(null);
  const inputs = React.useRef(new Map<string, HTMLInputElement>());

  const add = useAppMutation({
    mutationFn: metersApi.addReading,
    error: 'Could not save the reading',
    invalidate: [keys.meters.all, ['readings'], keys.dashboard.staff, keys.dashboard.admin],
  });

  const sorted = [...(meters.data ?? [])].sort(routeOrder);
  const groups = [...new Set(sorted.map(routeGroup))];
  const inGroup = sorted.filter((m) => group === ALL || routeGroup(m) === group);
  const isDone = (m: Meter) => !!saved[m.id] || isReadInPeriod(m, year, month);
  const visible = inGroup.filter((m) => show === 'all' || !isReadInPeriod(m, year, month) || saved[m.id]);
  const doneCount = inGroup.filter(isDone).length;
  const flaggedCount = Object.values(saved).filter((s) => s.flagged).length;
  const pct = inGroup.length ? Math.round((doneCount / inGroup.length) * 100) : 0;

  const focusNext = (fromId: string) => {
    const idx = visible.findIndex((m) => m.id === fromId);
    const next = visible.slice(idx + 1).find((m) => !isDone(m) && m.id !== fromId);
    if (next) inputs.current.get(next.id)?.focus();
  };

  const save = (m: Meter) => {
    const check = checkReading(values[m.id] ?? '', lastValue(m));
    if (check.kind === 'empty' || check.kind === 'invalid') {
      inputs.current.get(m.id)?.focus();
      return;
    }
    if (check.kind === 'lower' && !confirmLow.has(m.id)) {
      setConfirmLow((s) => new Set(s).add(m.id));
      return;
    }
    setSavingId(m.id);
    add.mutate(
      { meterId: m.id, body: { readingValue: check.value, readingDate: toIsoDateTime(new Date()), notes: null } },
      {
        onSuccess: (r) => {
          setSaved((s) => ({ ...s, [m.id]: { value: check.value, usage: check.kind === 'ok' ? check.usage : null, flagged: !!r.flagged } }));
          setValues((v) => ({ ...v, [m.id]: '' }));
          setConfirmLow((s) => {
            const n = new Set(s);
            n.delete(m.id);
            return n;
          });
          focusNext(m.id);
        },
        onSettled: () => setSavingId(null),
      },
    );
  };

  return (
    <>
      <PageHeader
        title="Reading round"
        description="Walk the route building by building. Each reading saves on its own, and a reading lower than the last one asks before it is flagged."
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Section>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="round-group">Building</Label>
              <Select value={group} onValueChange={setGroup}>
                <SelectTrigger id="round-group">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All buildings</SelectItem>
                  {groups.map((g) => (
                    <SelectItem key={g} value={g}>
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium" id="round-show">
                Show
              </span>
              <div role="group" aria-labelledby="round-show" className="inline-flex h-9 w-fit rounded-md border p-0.5">
                {(['pending', 'all'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={show === v}
                    onClick={() => setShow(v)}
                    className={cn(
                      'rounded-[5px] px-3 text-[13px] transition-colors duration-150',
                      show === v ? 'bg-selected font-medium text-foreground' : 'text-subtle hover:text-foreground',
                    )}
                  >
                    {v === 'pending' ? 'Still to read' : 'All meters'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Section>
        <Card className="px-5 py-4">
          <p className="text-[13px] text-subtle">Progress for {formatPeriod(year, month)}</p>
          <p className="mt-1.5 text-[28px] leading-8 font-medium tabular">
            {doneCount} <span className="text-base font-normal text-muted-foreground">of {inGroup.length} read</span>
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-raised" role="progressbar" aria-label="Meters read" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <div className="h-full rounded-full bg-primary transition-[width] duration-500 ease-[var(--ease-soft)]" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {flaggedCount > 0 ? `${flaggedCount} saved as flagged this round` : 'Press Enter to save and move to the next meter.'}
          </p>
        </Card>
      </div>

      <Section flush title={group === ALL ? 'Route' : group} description={`${visible.length} meters in route order`}>
        {meters.error ? (
          <ErrorState error={meters.error} onRetry={meters.refetch} />
        ) : meters.isLoading ? (
          <LoadingRows />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={CircleCheck}
            title={inGroup.length ? 'Every meter here is read for this month' : 'No meters yet'}
            description={inGroup.length ? 'Switch to “All meters” to review them.' : 'Register meters under Admin → Meters.'}
          />
        ) : (
          <ul className="divide-y" aria-label="Meters to read">
            {visible.map((m) => {
              const last = lastValue(m);
              const text = values[m.id] ?? '';
              const check = checkReading(text, last);
              const done = saved[m.id];
              const readBefore = !done && isReadInPeriod(m, year, month);
              const needsConfirm = check.kind === 'lower' && confirmLow.has(m.id);
              const helpId = `round-help-${m.id}`;
              return (
                <li
                  key={m.id}
                  className={cn(
                    'grid gap-3 px-5 py-3.5 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.4fr)] sm:items-center',
                    done && 'bg-raised/40',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Gauge className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{meterOwnerLabel(m)}</p>
                      <IdTag className="mt-0.5">{m.id}</IdTag>
                    </div>
                  </div>
                  <div className="text-[13px]">
                    <p className="text-muted-foreground">Last reading</p>
                    <p className="tabular">
                      {last === null ? 'None yet' : `${formatNumber(last)} kWh`}
                      {m.lastReadingDate && <span className="text-muted-foreground"> · {formatDate(m.lastReadingDate)}</span>}
                    </p>
                  </div>
                  {done ? (
                    <p className="flex items-center gap-2 text-[13px]" role="status">
                      {done.flagged ? (
                        <TriangleExclamationPoint className="size-4 text-warning" strokeWidth={1.5} />
                      ) : (
                        <CircleCheck className="size-4 text-success" strokeWidth={1.5} />
                      )}
                      <span>
                        Saved {formatNumber(done.value)} kWh
                        {done.flagged ? ' · flagged for review' : done.usage !== null ? ` · ${formatNumber(done.usage)} kWh used` : ''}
                      </span>
                    </p>
                  ) : (
                    <div className="flex flex-col gap-1">
                      <div className="flex gap-2">
                        <Input
                          ref={(el) => {
                            if (el) inputs.current.set(m.id, el);
                            else inputs.current.delete(m.id);
                          }}
                          inputMode="decimal"
                          autoComplete="off"
                          placeholder={readBefore ? 'Read this month' : 'kWh'}
                          aria-label={`Reading for ${m.id}`}
                          aria-describedby={helpId}
                          aria-invalid={check.kind === 'invalid' || undefined}
                          value={text}
                          onChange={(e) => {
                            const v = e.target.value;
                            setValues((s) => ({ ...s, [m.id]: v }));
                            if (confirmLow.has(m.id)) {
                              setConfirmLow((s) => {
                                const n = new Set(s);
                                n.delete(m.id);
                                return n;
                              });
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              save(m);
                            }
                          }}
                          className="tabular"
                        />
                        <Button
                          variant={needsConfirm ? 'destructive' : 'secondary'}
                          onClick={() => save(m)}
                          loading={savingId === m.id}
                          disabled={check.kind === 'empty' || check.kind === 'invalid'}
                          className="shrink-0"
                        >
                          {needsConfirm ? 'Save as flagged' : 'Save'}
                        </Button>
                      </div>
                      <p
                        id={helpId}
                        className={cn(
                          'text-xs',
                          check.kind === 'invalid' ? 'text-destructive' : check.kind === 'lower' ? 'text-warning' : 'text-muted-foreground',
                        )}
                        role={check.kind === 'invalid' ? 'alert' : undefined}
                      >
                        {check.kind === 'invalid'
                          ? check.message
                          : check.kind === 'lower'
                            ? `Lower than the last reading (${formatNumber(check.last)} kWh). ${needsConfirm ? 'Save again to keep it as flagged.' : 'It will be flagged for review.'}`
                            : check.kind === 'ok' && check.usage !== null
                              ? `${formatNumber(check.usage)} kWh since the last reading`
                              : readBefore
                                ? 'Already read this month. Saving adds another reading.'
                                : ' '}
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </>
  );
}
