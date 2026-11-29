'use client';

/**
 * Society billing settings. All six fields are loaded and saved together: v1 sent only four, and
 * the backend overwrote the other two (default due days, reminder days) with 0 on every save.
 */
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, NumberField } from '@/components/ui/form';
import { ErrorState, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import type { GlobalSettings } from '@/types/api';
import { useGlobalSettings, useSaveSettings } from '@/features/billing/api';

const num = (msg: string) => z.number({ error: msg });
const schema = z.object({
  gstRate: num('Enter the GST rate').min(0, 'GST rate cannot be negative').max(100, 'GST rate cannot exceed 100%'),
  lateFeePercentage: num('Enter the late fee').min(0, 'Late fee cannot be negative').max(100, 'Late fee cannot exceed 100%'),
  electricityRate: num('Enter the electricity rate').min(0, 'Electricity rate cannot be negative'),
  paymentGatewayEnabled: z.boolean(),
  defaultDueDaysOffset: num('Enter the number of days').int('Use whole days').min(0, 'Use 0 or more'),
  reminderDaysBeforeDueDate: num('Enter the number of days').int('Use whole days').min(0, 'Use 0 or more'),
});
type Values = z.infer<typeof schema>;

/** `embedded`: shown inside Finance → Bill format and rules (no page header). */
export function SettingsPage({ embedded = false, readOnly = false }: { embedded?: boolean; readOnly?: boolean } = {}) {
  const settings = useGlobalSettings();
  const save = useSaveSettings();
  const form = useForm<Values>({ resolver: zodResolver(schema) });

  React.useEffect(() => {
    if (settings.data) {
      const s = settings.data;
      form.reset({
        gstRate: s.gstRate,
        lateFeePercentage: s.lateFeePercentage,
        electricityRate: s.electricityRate,
        paymentGatewayEnabled: s.paymentGatewayEnabled,
        defaultDueDaysOffset: s.defaultDueDaysOffset,
        reminderDaysBeforeDueDate: s.reminderDaysBeforeDueDate,
      });
    }
  }, [settings.data, form]);

  const onSubmit = (v: Values) => save.mutate({ ...(settings.data as GlobalSettings), ...v });

  return (
    <>
      {embedded ? (
        <h2 className="mb-4 text-[17px] font-medium">Tax, electricity and reminders</h2>
      ) : (
        <PageHeader title="Billing settings" description="Tax, late fee and electricity rate used when bills are generated for this society." />
      )}
      {settings.isLoading ? (
        <Section>
          <LoadingRows rows={4} />
        </Section>
      ) : settings.error ? (
        <Section>
          <ErrorState error={settings.error} onRetry={settings.refetch} />
        </Section>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex max-w-3xl flex-col gap-6" noValidate aria-label="Tax, electricity and reminders">
            <fieldset disabled={readOnly} className="flex flex-col gap-6">
            <Section title="Tax and fees" description="Item-level taxability is set on each bill item.">
              <div className="grid gap-5 sm:grid-cols-2">
                <NumberField<Values> name="gstRate" label="GST rate (%)" step="0.01" description="Split equally into CGST and SGST on bills" />
                <NumberField<Values>
                  name="lateFeePercentage"
                  label="Late fee (%)"
                  step="0.1"
                  description="Used when interest is set to “Late fee % once per bill”. 0 for none."
                />
              </div>
            </Section>
            <Section title="Electricity">
              <div className="grid gap-5 sm:grid-cols-2">
                <NumberField<Values> name="electricityRate" label="Rate per kWh (₹)" step="0.01" description="Used to price shared common-area consumption in the monthly run" />
              </div>
            </Section>
            <Section title="Due dates and reminders">
              <div className="grid gap-5 sm:grid-cols-2">
                <NumberField<Values> name="defaultDueDaysOffset" label="Days to pay" step={1} description="Days between the bill date and its due date" />
                <NumberField<Values> name="reminderDaysBeforeDueDate" label="Reminder (days before due)" step={1} description="When residents get a payment reminder" />
              </div>
            </Section>
            {/* paymentGatewayEnabled is round-tripped but not shown: v1 hid it, and checkout availability is
                decided by the server's Razorpay keys, not by this flag. */}
            </fieldset>
            <div hidden={readOnly}>
              <Button type="submit" loading={save.isPending} disabled={!form.formState.isDirty}>
                Save settings
              </Button>
            </div>
          </form>
        </Form>
      )}
    </>
  );
}
