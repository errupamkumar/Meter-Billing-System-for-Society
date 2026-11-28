'use client';

/**
 * Invoice entry, kept as simple as a Tally sales voucher: pick the customer, type the lines, see
 * the GST and total add up as you go, then save a draft or save and issue.
 * Shortcuts: Enter in the last GST cell adds a line; Ctrl+S saves a draft; Ctrl+Enter saves and issues.
 */
import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash, UserPlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, SelectField, TextareaField, TextField } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ErrorState, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { formatCurrency, toIsoDate } from '@/lib/format';
import { financeApi, fk, isIncome, useAccounts, useCan, useFinanceMutation, useFinanceSettings, useParties, type FinanceSettings, type Invoice } from './api';
import { Gate } from './components';
import { PartyDialog } from './dialogs';

const line = z.object({
  description: z.string().trim().min(1, 'Describe the item'),
  hsnSac: z.string().trim().max(20).optional(),
  accountId: z.string().optional(),
  quantity: z.number({ error: 'Qty' }).positive('Must be more than 0'),
  rate: z.number({ error: 'Rate' }).min(0, 'Cannot be negative'),
  taxRate: z.number({ error: 'GST %' }).min(0).max(100, 'At most 100'),
});
const schema = z.object({
  partyId: z.string({ error: 'Choose the customer' }).min(1, 'Choose the customer'),
  date: z.string().min(1, 'Enter the invoice date'),
  dueDate: z.string().min(1, 'Enter the due date'),
  interState: z.enum(['no', 'yes']),
  notes: z.string().max(2000).optional(),
  custom: z.record(z.string(), z.string()),
  lines: z.array(line).min(1, 'Add at least one line'),
});
type Values = z.infer<typeof schema>;

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Live totals, computed the same way as the server (per line, rounded to paise). */
export function invoiceTotals(lines: { quantity?: number | null; rate?: number | null; taxRate?: number | null }[], interState: boolean) {
  let subtotal = 0;
  let tax = 0;
  for (const l of lines) {
    const amount = round2((l.quantity || 0) * (l.rate || 0));
    subtotal += amount;
    tax += round2((amount * (l.taxRate || 0)) / 100);
  }
  subtotal = round2(subtotal);
  tax = round2(tax);
  const cgst = interState ? 0 : round2(tax / 2);
  return { subtotal, tax, cgst, sgst: interState ? 0 : round2(tax - cgst), igst: interState ? tax : 0, total: round2(subtotal + tax) };
}

const addDays = (iso: string, days: number) => {
  const [y, m, d] = iso.split('-').map(Number);
  return toIsoDate(new Date(y, m - 1, d + days));
};

function Editor({ settings, existing }: { settings: FinanceSettings; existing?: Invoice }) {
  const router = useRouter();
  const { can, me } = useCan();
  const parties = useParties();
  const accounts = useAccounts();
  const [partyOpen, setPartyOpen] = React.useState(false);
  const today = toIsoDate(new Date());
  const defaultTax = Number(settings.defaultTaxRate ?? 18);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: existing
      ? {
          partyId: existing.party.id,
          date: existing.date,
          dueDate: existing.dueDate,
          interState: existing.interState ? 'yes' : 'no',
          notes: existing.notes ?? '',
          custom: existing.customFields ?? {},
          lines: existing.lines.map((l) => ({ description: l.description, hsnSac: l.hsnSac ?? '', accountId: l.accountId, quantity: l.quantity, rate: l.rate, taxRate: l.taxRate })),
        }
      : {
          partyId: '',
          date: today,
          dueDate: addDays(today, settings.defaultDueDays),
          interState: 'no',
          notes: '',
          custom: {},
          lines: [{ description: '', hsnSac: '', accountId: '', quantity: 1, rate: 0, taxRate: defaultTax }],
        },
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'lines' });
  const watched = useWatch({ control: form.control, name: 'lines' });
  const inter = useWatch({ control: form.control, name: 'interState' }) === 'yes';
  const totals = invoiceTotals(watched ?? [], inter);

  const customers = (parties.data ?? []).filter((p) => p.type !== 'VENDOR' && p.active).map((p) => ({ value: p.id, label: p.gstin ? `${p.name} · ${p.gstin}` : p.name }));
  const income = (accounts.data ?? []).filter((a) => isIncome(a) && a.active);
  const defaultIncome = income.find((a) => a.systemKey === 'SALES')?.id ?? income[0]?.id ?? '';
  const canIssue = me?.invoiceApprovalRequired ? can('INVOICE_APPROVE') : can('INVOICE_CREATE');

  const save = useFinanceMutation({
    mutationFn: financeApi.saveInvoice,
    success: (inv) => (inv.status === 'DRAFT' ? 'Draft saved' : `Invoice ${inv.number} issued`),
    successDescription: (inv) => (inv.status === 'DRAFT' ? (me?.invoiceApprovalRequired && !canIssue ? 'It is waiting for approval.' : undefined) : 'It is posted to the books.'),
    error: 'Could not save the invoice',
    onSuccess: (inv) => router.push(`/finance/invoices/${inv.id}`),
  });

  const submit = (issue: boolean) =>
    form.handleSubmit((v) => {
      if (issue) {
        const missing = settings.customFields.find((f) => f.required && !v.custom?.[f.key]?.trim());
        if (missing) {
          form.setError(`custom.${missing.key}` as const, { message: `${missing.label} is required to issue` });
          return;
        }
      }
      save.mutate({
        id: existing?.id,
        body: {
          partyId: v.partyId,
          date: v.date,
          dueDate: v.dueDate,
          interState: v.interState === 'yes',
          notes: v.notes || null,
          customFields: v.custom,
          issue,
          lines: v.lines.map((l) => ({ description: l.description, hsnSac: l.hsnSac || null, accountId: l.accountId || defaultIncome || null, quantity: l.quantity, rate: l.rate, taxRate: l.taxRate })),
        },
      });
    })();

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void submit(false);
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && canIssue) {
        e.preventDefault();
        void submit(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const addLine = () => {
    append({ description: '', hsnSac: '', accountId: defaultIncome, quantity: 1, rate: 0, taxRate: defaultTax });
    setTimeout(() => form.setFocus(`lines.${fields.length}.description`), 0);
  };
  const err = form.formState.errors;
  const cell = 'h-9 rounded-md';

  return (
    <Form {...form}>
      <form onSubmit={(e) => e.preventDefault()} noValidate className="flex flex-col gap-6">
        <Section title="Customer and dates">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="flex items-end gap-2 md:col-span-2">
              <SelectField<Values> name="partyId" label="Customer" required options={customers} placeholder={parties.isLoading ? 'Loading' : 'Select'} className="min-w-0 flex-1" />
              {can('PARTY_MANAGE') && (
                <Button type="button" variant="secondary" onClick={() => setPartyOpen(true)}>
                  <UserPlus /> New
                </Button>
              )}
            </div>
            <TextField<Values> name="date" label="Invoice date" type="date" required />
            <TextField<Values> name="dueDate" label="Due date" type="date" required />
            <SelectField<Values>
              name="interState"
              label="Place of supply"
              options={[
                { value: 'no', label: 'Same state (CGST + SGST)' },
                { value: 'yes', label: 'Other state (IGST)' },
              ]}
            />
            {settings.customFields.map((f) => (
              <TextField<Values> key={f.key} name={`custom.${f.key}`} label={f.label} required={f.required} />
            ))}
          </div>
        </Section>

        <Section flush title="Items" description="Enter in the last GST box adds a line." actions={<span className="text-xs text-muted-foreground">Ctrl+S saves a draft{canIssue ? ' · Ctrl+Enter issues' : ''}</span>}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm" aria-label="Invoice lines">
              <thead className="bg-raised/60 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="w-8 px-3 py-2 font-normal">#</th>
                  <th className="px-2 py-2 font-normal">Description</th>
                  <th className="w-28 px-2 py-2 font-normal">HSN/SAC</th>
                  <th className="w-52 px-2 py-2 font-normal">Income account</th>
                  <th className="w-24 px-2 py-2 text-right font-normal">Qty</th>
                  <th className="w-32 px-2 py-2 text-right font-normal">Rate (₹)</th>
                  <th className="w-24 px-2 py-2 text-right font-normal">GST %</th>
                  <th className="w-32 px-2 py-2 text-right font-normal">Amount</th>
                  <th className="w-10 px-2 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {fields.map((f, i) => {
                  const l = watched?.[i];
                  const amount = round2((l?.quantity || 0) * (l?.rate || 0));
                  const le = err.lines?.[i];
                  return (
                    <tr key={f.id} className="align-top">
                      <td className="px-3 py-2.5 text-muted-foreground tabular">{i + 1}</td>
                      <td className="px-2 py-1.5">
                        <Input {...form.register(`lines.${i}.description`)} aria-label={`Line ${i + 1} description`} aria-invalid={!!le?.description || undefined} placeholder="Community hall hire" className={cell} />
                        {le?.description && <p className="mt-1 text-xs text-destructive">{le.description.message}</p>}
                      </td>
                      <td className="px-2 py-1.5">
                        <Input {...form.register(`lines.${i}.hsnSac`)} aria-label={`Line ${i + 1} HSN or SAC`} placeholder="997212" className={cn(cell, 'font-mono')} />
                      </td>
                      <td className="px-2 py-1.5">
                        <Select value={l?.accountId || defaultIncome} onValueChange={(v) => form.setValue(`lines.${i}.accountId`, v)}>
                          <SelectTrigger aria-label={`Line ${i + 1} income account`} className={cell}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {income.map((a) => (
                              <SelectItem key={a.id} value={a.id}>
                                {a.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="px-2 py-1.5">
                        <Input type="number" step="0.001" min="0" {...form.register(`lines.${i}.quantity`, { valueAsNumber: true })} aria-label={`Line ${i + 1} quantity`} aria-invalid={!!le?.quantity || undefined} className={cn(cell, 'text-right')} />
                      </td>
                      <td className="px-2 py-1.5">
                        <Input type="number" step="0.01" min="0" {...form.register(`lines.${i}.rate`, { valueAsNumber: true })} aria-label={`Line ${i + 1} rate`} aria-invalid={!!le?.rate || undefined} className={cn(cell, 'text-right')} />
                      </td>
                      <td className="px-2 py-1.5">
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          {...form.register(`lines.${i}.taxRate`, { valueAsNumber: true })}
                          aria-label={`Line ${i + 1} GST percent`}
                          className={cn(cell, 'text-right')}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && i === fields.length - 1) {
                              e.preventDefault();
                              addLine();
                            }
                          }}
                        />
                      </td>
                      <td className="px-2 py-2.5 text-right tabular">{formatCurrency(amount)}</td>
                      <td className="px-2 py-1.5">
                        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove line ${i + 1}`} disabled={fields.length === 1} onClick={() => remove(i)}>
                          <Trash />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-4 border-t px-5 py-4 md:flex-row md:items-start md:justify-between">
            <Button type="button" variant="secondary" onClick={addLine}>
              <Plus /> Add line
            </Button>
            <dl className="grid w-full max-w-xs grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 text-sm" aria-label="Totals" aria-live="polite">
              <dt className="text-subtle">Taxable value</dt>
              <dd className="text-right tabular">{formatCurrency(totals.subtotal)}</dd>
              {inter ? (
                <>
                  <dt className="text-subtle">IGST</dt>
                  <dd className="text-right tabular">{formatCurrency(totals.igst)}</dd>
                </>
              ) : (
                <>
                  <dt className="text-subtle">CGST</dt>
                  <dd className="text-right tabular">{formatCurrency(totals.cgst)}</dd>
                  <dt className="text-subtle">SGST</dt>
                  <dd className="text-right tabular">{formatCurrency(totals.sgst)}</dd>
                </>
              )}
              <dt className="border-t pt-1.5 font-medium">Total</dt>
              <dd className="border-t pt-1.5 text-right text-base font-medium tabular" data-testid="invoice-total">
                {formatCurrency(totals.total)}
              </dd>
            </dl>
          </div>
        </Section>

        <Section title="Notes">
          <TextareaField<Values> name="notes" label="Notes on the invoice" rows={2} placeholder="Event on 14 December, 6 pm to 10 pm" />
        </Section>

        <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-end gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur-[2px] sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          {me?.invoiceApprovalRequired && !canIssue && <p className="mr-auto text-[13px] text-subtle">Invoices need approval before they are issued. Save a draft for an approver.</p>}
          <Button type="button" variant="ghost" asChild>
            <Link href={existing ? `/finance/invoices/${existing.id}` : '/finance/invoices'}>Cancel</Link>
          </Button>
          <Button type="button" variant="secondary" loading={save.isPending && !save.variables?.body.issue} onClick={() => void submit(false)}>
            Save draft
          </Button>
          {canIssue && (
            <Button type="button" loading={save.isPending && !!save.variables?.body.issue} onClick={() => void submit(true)}>
              Save and issue
            </Button>
          )}
        </div>
      </form>
      <PartyDialog open={partyOpen} onOpenChange={setPartyOpen} defaultType="CUSTOMER" onSaved={(p) => form.setValue('partyId', p.id, { shouldValidate: true })} />
    </Form>
  );
}

function EditorLoader() {
  const params = useParams<{ id?: string }>();
  const id = params?.id;
  const settings = useFinanceSettings();
  const existing = useQuery({ queryKey: fk.invoice(id), queryFn: () => financeApi.invoice(id!), enabled: !!id });
  if (settings.error || existing.error) return <Section><ErrorState error={settings.error ?? existing.error} onRetry={() => void (settings.refetch(), existing.refetch())} /></Section>;
  if (!settings.data || (id && !existing.data)) return <Section><LoadingRows rows={6} /></Section>;
  if (existing.data && existing.data.status !== 'DRAFT') {
    return (
      <Section>
        <p className="text-sm">
          Invoice {existing.data.number} is issued and can no longer be edited.{' '}
          <Link className="text-primary hover:underline" href={`/finance/invoices/${existing.data.id}`}>
            Open it
          </Link>
        </p>
      </Section>
    );
  }
  return <Editor settings={settings.data} existing={existing.data} />;
}

export function InvoiceEditorPage() {
  const params = useParams<{ id?: string }>();
  return (
    <Gate permission="INVOICE_CREATE" module="invoicing">
      <PageHeader
        title={params?.id ? 'Edit draft invoice' : 'New invoice'}
        description="Choose the customer, add the items, and the GST and total update as you type."
        back={{ href: '/finance/invoices', label: 'Invoices' }}
      />
      <EditorLoader />
    </Gate>
  );
}
