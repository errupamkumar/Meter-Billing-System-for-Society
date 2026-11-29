'use client';

/**
 * Finance → Bill format and rules. One screen for everything that decides how a society's maintenance
 * bill is numbered, dated, charged and printed, with a live preview and compliance warnings.
 * Tax, electricity and reminder settings (the former "Billing settings" page) sit underneath.
 */
import * as React from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Form, NumberField, SelectField, SwitchField, TextareaField, TextField } from '@/components/ui/form';
import { ErrorState, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import type { BillingProfile } from '@/types/api';
import { useCan } from '@/features/finance/api';
import { useComplexLookup } from '@/features/property/api';
import { useBillingProfile, useGlobalSettings, useSaveBillingProfile } from './api';
import { BillDocument } from './bill-document';
import { formatBillNumber, interestLabel, interestSummary, sampleBill, validateBillNumberFormat } from './bill-format';
import { SettingsPage } from '@/features/settings/settings-page';

const ROUNDING = [
  { value: 'NONE', label: 'No rounding (paise)' },
  { value: 'NEAREST_RUPEE', label: 'Nearest rupee' },
  { value: 'UP_RUPEE', label: 'Up to the rupee' },
  { value: 'DOWN_RUPEE', label: 'Down to the rupee' },
];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const rounding = z.enum(['NONE', 'NEAREST_RUPEE', 'UP_RUPEE', 'DOWN_RUPEE']);
const optional = (max: number) => z.string().max(max, `Use at most ${max} characters`).nullable().optional();

const schema = z.object({
  billNumberFormat: z.string().trim().superRefine((v, ctx) => {
    const msg = validateBillNumberFormat(v);
    if (msg) ctx.addIssue({ code: 'custom', message: msg });
  }),
  billNumberPrefix: z.string().regex(/^[A-Za-z0-9/_.-]*$/, 'Use letters, digits and / - _ .').max(20).nullable().optional(),
  billNumberPadding: z.number({ error: 'Enter 1 to 8' }).int().min(1, 'Enter 1 to 8').max(8, 'Enter 1 to 8'),
  fyStartMonth: z.string(),
  billDateRule: z.enum(['GENERATION_DATE', 'FIRST_OF_PERIOD']),
  dueRule: z.enum(['DAYS_AFTER_BILL_DATE', 'DAY_OF_MONTH']),
  dueDayOfMonth: z.number({ error: 'Enter a day' }).int().min(1, 'Use 1 to 28').max(28, 'Use 1 to 28'),
  interestMethod: z.enum(['NONE', 'FLAT_PERCENT', 'ANNUAL_RATE_MONTHLY', 'ANNUAL_RATE_DAILY', 'FIXED_AMOUNT']),
  interestRateAnnual: z.number({ error: 'Enter a rate' }).min(0, 'Use 0 or more').max(100, 'Use at most 100'),
  interestFixedAmount: z.number({ error: 'Enter an amount' }).min(0, 'Use 0 or more'),
  interestGraceDays: z.number({ error: 'Enter days' }).int().min(0).max(365),
  interestLabel: z.string().trim().min(1, 'Enter the label printed on the bill').max(60),
  interestRounding: rounding,
  gstApplicable: z.boolean(),
  lineRounding: rounding,
  totalRounding: rounding,
  layout: z.enum(['CLASSIC_GST', 'SOCIETY_STANDARD']),
  billTitle: z.string().trim().min(1, 'Enter a title').max(80),
  registrationNumber: optional(200),
  unitLabel: z.string().trim().min(1, 'Enter a label').max(30),
  commercialUnitLabel: z.string().trim().min(1, 'Enter a label').max(30),
  showZeroLines: z.boolean(),
  notes: optional(3000),
  payeeName: optional(160),
  bankDetails: optional(500),
  signatoryFor: optional(160),
  signatoryTitle: optional(160),
  footerNote: optional(300),
  maxInterestRateAnnual: z.number({ error: 'Enter a limit' }).min(0).max(100),
  maxPercentOfHead: z.number({ error: 'Enter a limit' }).min(0).max(100),
});
type Values = z.infer<typeof schema>;

function toValues(p: BillingProfile): Values {
  return { ...p, fyStartMonth: String(p.fyStartMonth), interestRateAnnual: Number(p.interestRateAnnual), interestFixedAmount: Number(p.interestFixedAmount), maxInterestRateAnnual: Number(p.maxInterestRateAnnual), maxPercentOfHead: Number(p.maxPercentOfHead) };
}

function toProfile(v: Values): BillingProfile {
  return { ...v, fyStartMonth: Number(v.fyStartMonth), billNumberPrefix: v.billNumberPrefix || null } as BillingProfile;
}

export function BillFormatPage() {
  const profile = useBillingProfile();
  const settings = useGlobalSettings();
  const complexes = useComplexLookup();
  const save = useSaveBillingProfile();
  const canEdit = useCan().billing('BILLING_CONFIGURE');
  const form = useForm<Values>({ resolver: zodResolver(schema) });

  React.useEffect(() => {
    if (profile.data) form.reset(toValues(profile.data));
  }, [profile.data, form]);

  const values = useWatch({ control: form.control }) as Values;
  const live: BillingProfile | null = profile.data && values.billNumberFormat !== undefined ? { ...profile.data, ...toProfile(values) } : null;
  const society = complexes.data?.[0];
  const preview = live ? sampleBill(live, { name: society?.name ?? 'Your housing society', address: society?.address }) : null;
  const sampleNumber = live && !validateBillNumberFormat(live.billNumberFormat) ? formatBillNumber(live, { date: new Date(), unit: 'A-101', seq: 139 }) : '—';
  const method = values.interestMethod;
  const usesRate = method === 'ANNUAL_RATE_MONTHLY' || method === 'ANNUAL_RATE_DAILY';

  const onSubmit = (v: Values) => save.mutate({ ...(profile.data as BillingProfile), ...toProfile(v) });

  return (
    <>
      <PageHeader
        title="Bill format and rules"
        description="How maintenance bills are numbered, dated, charged and printed for this society. Changes apply to bills generated from now on."
      />
      {profile.isLoading ? (
        <Section>
          <LoadingRows rows={6} />
        </Section>
      ) : profile.error ? (
        <Section>
          <ErrorState error={profile.error} onRetry={profile.refetch} />
        </Section>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,760px)]">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-6" noValidate aria-label="Bill format and rules">
              {(profile.data?.warnings?.length ?? 0) > 0 && (
                <div role="status" className="rounded-lg border border-warning/40 bg-warning/10 p-4 text-[13px]">
                  <p className="flex items-center gap-2 font-medium">
                    <TriangleAlert className="size-4" strokeWidth={1.5} aria-hidden /> Check these before the next bill run
                  </p>
                  <ul className="mt-2 list-disc pl-5">
                    {profile.data?.warnings?.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
              <fieldset disabled={!canEdit} className="flex flex-col gap-6">
                <Section title="Bill numbers" description={`Example: ${sampleNumber}`}>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <TextField<Values>
                      name="billNumberFormat"
                      label="Format"
                      required
                      description="Tokens: {SEQ} running number, {FY} 26-27, {YYYY}, {MM}, {UNIT}, {PREFIX}. Must include {SEQ}."
                    />
                    <TextField<Values> name="billNumberPrefix" label="Prefix" description="Used by {PREFIX}, e.g. MB" />
                    <NumberField<Values> name="billNumberPadding" label="Digits in the running number" step={1} min={1} max={8} description="3 gives 001, 1 gives 1" />
                    <SelectField<Values>
                      name="fyStartMonth"
                      label="Financial year starts in"
                      options={MONTHS.map((m, i) => ({ value: String(i + 1), label: m }))}
                      description="Numbering restarts each financial year when the format has {FY}"
                    />
                  </div>
                </Section>

                <Section title="Bill date and due date">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <SelectField<Values>
                      name="billDateRule"
                      label="Bill date"
                      options={[
                        { value: 'GENERATION_DATE', label: 'The day bills are generated' },
                        { value: 'FIRST_OF_PERIOD', label: 'The 1st of the billed month' },
                      ]}
                    />
                    <SelectField<Values>
                      name="dueRule"
                      label="Due date"
                      options={[
                        { value: 'DAYS_AFTER_BILL_DATE', label: `${settings.data?.defaultDueDaysOffset ?? 15} days after the bill date` },
                        { value: 'DAY_OF_MONTH', label: 'A fixed day of the month' },
                      ]}
                      description="The number of days is under Tax and fees below"
                    />
                    {values.dueRule === 'DAY_OF_MONTH' && <NumberField<Values> name="dueDayOfMonth" label="Due on day" step={1} min={1} max={28} />}
                  </div>
                </Section>

                <Section title="Interest on late payment" description={live ? interestSummary(live, settings.data?.lateFeePercentage) : undefined}>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <SelectField<Values>
                      name="interestMethod"
                      label="Charge"
                      options={[
                        { value: 'NONE', label: 'No interest' },
                        { value: 'FLAT_PERCENT', label: 'Late fee % once per bill' },
                        { value: 'ANNUAL_RATE_MONTHLY', label: 'Annual rate, charged monthly' },
                        { value: 'ANNUAL_RATE_DAILY', label: 'Annual rate, for the days overdue' },
                        { value: 'FIXED_AMOUNT', label: 'Fixed amount' },
                      ]}
                    />
                    {usesRate && <NumberField<Values> name="interestRateAnnual" label="Rate (% a year)" step="0.01" description="Simple interest on the unpaid outstanding" />}
                    {method === 'FIXED_AMOUNT' && <NumberField<Values> name="interestFixedAmount" label="Amount (₹)" step="0.01" />}
                    {method !== 'NONE' && (
                      <>
                        <NumberField<Values> name="interestGraceDays" label="Grace days after the due date" step={1} min={0} />
                        <TextField<Values>
                          name="interestLabel"
                          label="Printed as"
                          description={`Shows as “${interestLabel(values.interestLabel, values.interestRateAnnual)}”. {RATE} is replaced by the rate.`}
                        />
                        <SelectField<Values> name="interestRounding" label="Round interest to" options={ROUNDING} />
                      </>
                    )}
                  </div>
                </Section>

                <Section title="GST and rounding">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <SwitchField<Values>
                      name="gstApplicable"
                      label="Society is registered for GST"
                      description="Off: no GST on any bill, whatever the charge heads say (most societies under ₹7,500 a month per member)"
                    />
                    <SelectField<Values> name="lineRounding" label="Round each charge to" options={ROUNDING} />
                    <SelectField<Values> name="totalRounding" label="Round the bill total to" options={ROUNDING} description="The difference is posted to Round off in the books" />
                  </div>
                </Section>

                <Section title="Printed bill">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <SelectField<Values>
                      name="layout"
                      label="Layout"
                      options={[
                        { value: 'SOCIETY_STANDARD', label: 'Society standard (particulars and outstanding)' },
                        { value: 'CLASSIC_GST', label: 'GST invoice (taxable and non-taxable columns)' },
                      ]}
                    />
                    <TextField<Values> name="billTitle" label="Title" />
                    <TextField<Values> name="registrationNumber" label="Registration number line" placeholder="Regn. No. TNA/(TNA)/HSG/TC/…" />
                    <TextField<Values> name="unitLabel" label="Unit label" description="e.g. Flat No" />
                    <TextField<Values> name="commercialUnitLabel" label="Label for commercial units" description="e.g. Shop No" />
                    <SwitchField<Values> name="showZeroLines" label="Print charges that are zero" description="e.g. Parking 0.00, so every bill lists the same heads" />
                    <TextField<Values> name="payeeName" label="Cheques payable to" />
                    <TextField<Values> name="bankDetails" label="Bank details for transfers" placeholder="HDFC Bank A/C 0000…, IFSC HDFC0000000" />
                    <TextField<Values> name="signatoryFor" label="Signature line" description="{SOCIETY} is replaced by the society name" />
                    <TextField<Values> name="signatoryTitle" label="Signatory" placeholder="Hon. Chairman / Secretary / Treasurer" />
                  </div>
                  <div className="mt-5 grid gap-5">
                    <TextareaField<Values> name="notes" label="Notes" rows={4} description="One note per line, printed as a numbered list" />
                    <TextField<Values> name="footerNote" label="Footer" />
                  </div>
                </Section>

                <Section title="Limits" description="The bill still generates; these only raise warnings above.">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <NumberField<Values> name="maxInterestRateAnnual" label="Highest interest rate allowed (% a year)" step="0.01" description="As approved by your general body or bye-laws" />
                    <NumberField<Values> name="maxPercentOfHead" label="Highest percentage-of-head charge (%)" step="0.01" description="Maharashtra caps non-occupancy charges at 10% of service charges" />
                  </div>
                </Section>
              </fieldset>

              {canEdit && (
                <div>
                  <Button type="submit" loading={save.isPending} disabled={!form.formState.isDirty}>
                    Save bill format
                  </Button>
                </div>
              )}
            </form>
          </Form>

          <div className="flex flex-col gap-3 xl:sticky xl:top-20 xl:self-start">
            <p className="text-[13px] text-subtle">Preview with sample figures (370 sq ft, tenanted, ₹1,628 outstanding)</p>
            {preview && live && <BillDocument bill={preview} profile={live} id="bill-format-preview" />}
          </div>
        </div>
      )}

      <div className="mt-8">
        <SettingsPage embedded readOnly={!canEdit} />
      </div>
    </>
  );
}
