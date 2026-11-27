'use client';

import * as React from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Form, SelectField, TextField } from '@/components/ui/form';
import { ConfirmDialog } from '@/components/shared/dialogs';
import { DefinitionList, ErrorState, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { formatDate, formatNumber, formatPeriod, toIsoDate, toNumber } from '@/lib/format';
import { meterOwnerLabel, meterTypeLabel, useLatestReading, useMeters } from '@/features/meters/api';
import { useAddReading } from './api';

const today = () => toIsoDate(new Date());

// v1 validation, unchanged: up to two decimals, positive, date not in the future and not before 2000.
const schema = z.object({
  meterId: z.string({ error: 'Select a meter' }).min(1, 'Select a meter'),
  readingValue: z
    .string()
    .trim()
    .min(1, 'Reading value is required')
    .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), 'Use a number with up to two decimals, e.g. 12345 or 12345.67')
    .refine((v) => Number.parseFloat(v) > 0, 'Reading must be a positive number'),
  readingDate: z
    .string()
    .min(1, 'Select the reading date')
    .refine((v) => v <= today(), 'The reading date cannot be in the future')
    .refine((v) => v >= '2000-01-01', 'The reading date is too far in the past'),
  notes: z.string().optional(),
});
type Values = z.infer<typeof schema>;

/** Today's date keeps the current time (as v1's default did); a picked past date is taken at 00:00. */
function toReadingDateTime(date: string) {
  return date === today() ? format(new Date(), "yyyy-MM-dd'T'HH:mm:ss") : `${date}T00:00:00`;
}

export function EnterReadingPage() {
  const meters = useMeters();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { meterId: '', readingValue: '', readingDate: today(), notes: '' } });
  const meterId = useWatch({ control: form.control, name: 'meterId' });
  const latest = useLatestReading(meterId || undefined);
  const [pendingLow, setPendingLow] = React.useState<Values | null>(null);
  const add = useAddReading(() => form.reset({ meterId: '', readingValue: '', readingDate: today(), notes: '' }));
  const meter = meters.data?.find((m) => m.id === meterId);

  const submit = (v: Values) =>
    add.mutate({ meterId: v.meterId, body: { readingValue: Number.parseFloat(v.readingValue), readingDate: toReadingDateTime(v.readingDate), notes: v.notes || null } });

  const onSubmit = (v: Values) => {
    const last = toNumber(latest.data?.readingValue);
    if (last !== null && Number.parseFloat(v.readingValue) < last) setPendingLow(v); // confirm before saving a lower reading
    else submit(v);
  };

  return (
    <>
      <PageHeader title="Enter reading" description="Record what the meter shows. Billing uses the reading’s date to place it in a month." />
      {meters.error ? (
        <Section>
          <ErrorState error={meters.error} title="Could not load meters" onRetry={meters.refetch} />
        </Section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Section title="New reading">
            {meters.isLoading ? (
              <LoadingRows rows={4} className="p-0" />
            ) : (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
                  <SelectField<Values>
                    name="meterId"
                    label="Meter"
                    required
                    placeholder="Select a meter"
                    options={(meters.data ?? []).map((m) => ({ value: m.id, label: `${m.locationDescription} · ${m.id}` }))}
                  />
                  <div className="grid gap-5 sm:grid-cols-2">
                    <TextField<Values> name="readingValue" label="Current reading (kWh)" required inputMode="decimal" placeholder="12345.67" disabled={!meterId} />
                    <TextField<Values> name="readingDate" label="Reading date" type="date" required max={today()} min="2000-01-01" disabled={!meterId} />
                  </div>
                  <TextField<Values> name="notes" label="Notes" placeholder="Meter access issue, estimated reading" disabled={!meterId} />
                  <div className="flex gap-2">
                    <Button type="submit" loading={add.isPending} disabled={!meterId}>
                      Save reading
                    </Button>
                  </div>
                </form>
              </Form>
            )}
          </Section>

          <Section title="Selected meter">
            {!meter ? (
              <p className="text-[13px] text-subtle">Select a meter to see its previous reading.</p>
            ) : (
              <DefinitionList
                columns={1}
                items={[
                  { label: 'Meter', value: <span className="font-mono text-[13px]">{meter.id}</span> },
                  { label: 'Serves', value: `${meterOwnerLabel(meter)} · ${meterTypeLabel(meter.type)}` },
                  {
                    label: 'Previous reading',
                    value: latest.isLoading ? 'Loading…' : latest.data ? `${formatNumber(latest.data.readingValue)} kWh` : 'No previous reading',
                  },
                  { label: 'Read on', value: latest.data ? formatDate(latest.data.readingDate) : '—' },
                  { label: 'Billing period', value: latest.data ? formatPeriod(latest.data.readingYear, latest.data.readingMonth) : '—' },
                ]}
              />
            )}
          </Section>
        </div>
      )}

      <ConfirmDialog
        open={!!pendingLow}
        onOpenChange={(o) => !o && setPendingLow(null)}
        title="This reading is lower than the last one"
        description={`You entered ${formatNumber(pendingLow?.readingValue)} kWh; the last recorded reading is ${formatNumber(latest.data?.readingValue)} kWh. Saving it marks the reading as flagged for review.`}
        confirmLabel="Save anyway"
        destructive={false}
        pending={add.isPending}
        onConfirm={() => {
          if (pendingLow) submit(pendingLow);
          setPendingLow(null);
        }}
      />
    </>
  );
}
