'use client';

/**
 * Day book (every voucher in a period) and voucher entry. Entry works like Tally's voucher screen:
 * choose the type, then debit and credit lines; it cannot be posted until debits equal credits.
 */
import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { Ban, NotebookPen, Plus, Printer, Trash } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge, Label } from '@/components/ui/primitives';
import { Form, SelectField, TextField } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DataTable, Pagination, SearchInput, Toolbar, type Column } from '@/components/shared/data-table';
import { PageHeader, Section } from '@/components/shared/page';
import { Switch } from '@/components/ui/toggles';
import { formatCurrency, formatDate, formatDateTime, toIsoDate } from '@/lib/format';
import { financeApi, fk, useAccounts, useCan, useFinanceMutation, VOUCHER_TYPES, voucherTypeLabel, type Voucher, type VoucherType } from './api';
import { Gate, PeriodBar } from './components';
import { CancelDialog } from './dialogs';
import { presetRange, type PresetKey } from './period';

const SOURCE_LABEL: Record<string, string> = {
  MANUAL: 'Voucher entry',
  INVOICE: 'Invoice',
  INVOICE_RECEIPT: 'Invoice receipt',
  EXPENSE: 'Expense',
  EXPENSE_PAYMENT: 'Vendor payment',
  MAINTENANCE_BILL: 'Maintenance bill',
  MAINTENANCE_PAYMENT: 'Maintenance payment',
};

// ------------------------------------------------------------------ entry
const lineSchema = z.object({
  accountId: z.string().min(1, 'Account'),
  debit: z.number().min(0).optional(),
  credit: z.number().min(0).optional(),
  description: z.string().max(500).optional(),
});
const schema = z
  .object({
    type: z.enum(['JOURNAL', 'SALES', 'RECEIPT', 'PURCHASE', 'PAYMENT', 'CONTRA']),
    date: z.string().min(1, 'Enter the date'),
    narration: z.string().trim().min(3, 'Describe the entry'),
    reference: z.string().max(120).optional(),
    lines: z.array(lineSchema).min(2),
  })
  .superRefine((v, ctx) => {
    v.lines.forEach((l, i) => {
      const d = l.debit || 0;
      const c = l.credit || 0;
      if (d > 0 && c > 0) ctx.addIssue({ code: 'custom', path: ['lines', i, 'credit'], message: 'Debit or credit, not both' });
    });
  });
type Values = z.infer<typeof schema>;

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function voucherTotals(lines: { debit?: number | null; credit?: number | null }[]) {
  const dr = round2(lines.reduce((s, l) => s + (Number.isFinite(l.debit) ? (l.debit as number) : 0), 0));
  const cr = round2(lines.reduce((s, l) => s + (Number.isFinite(l.credit) ? (l.credit as number) : 0), 0));
  return { dr, cr, diff: round2(dr - cr), balanced: dr > 0 && dr === cr };
}

function VoucherEntry({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const accounts = useAccounts();
  const options = (accounts.data ?? []).filter((a) => a.active);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'JOURNAL', date: toIsoDate(new Date()), narration: '', reference: '', lines: [{ accountId: '', debit: undefined, credit: undefined }, { accountId: '', debit: undefined, credit: undefined }] },
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'lines' });
  const lines = useWatch({ control: form.control, name: 'lines' });
  const type = useWatch({ control: form.control, name: 'type' });
  const t = voucherTotals(lines ?? []);
  const post = useFinanceMutation({
    mutationFn: financeApi.postVoucher,
    success: (v) => `Voucher ${v.number} posted`,
    error: 'Could not post the voucher',
    onSuccess: () => {
      onOpenChange(false);
      form.reset();
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl">
        <Form {...form}>
          <form
            noValidate
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={form.handleSubmit((v) =>
              post.mutate({
                type: v.type,
                date: v.date,
                narration: v.narration,
                reference: v.reference || undefined,
                lines: v.lines.filter((l) => (l.debit || 0) > 0 || (l.credit || 0) > 0).map((l) => ({ accountId: l.accountId, debit: l.debit || 0, credit: l.credit || 0, description: l.description || undefined })),
              }),
            )}
          >
            <DialogHeader>
              <DialogTitle>New voucher</DialogTitle>
              <p className="mt-1 text-[13px] text-subtle">{VOUCHER_TYPES.find((v) => v.value === type)?.hint}</p>
            </DialogHeader>
            <DialogBody className="flex flex-col gap-4 pb-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <SelectField<Values> name="type" label="Voucher type" required options={VOUCHER_TYPES.map((v) => ({ value: v.value, label: v.label }))} />
                <TextField<Values> name="date" label="Date" type="date" required />
                <TextField<Values> name="reference" label="Reference" placeholder="Cheque or bill number" />
              </div>
              <TextField<Values> name="narration" label="Narration" required placeholder="Being FD interest credited by the bank" />
              <div className="overflow-x-auto rounded-md border">
                <table className="w-full min-w-[640px] text-sm" aria-label="Voucher lines">
                  <thead className="bg-raised/60 text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-normal">Account</th>
                      <th className="w-36 px-2 py-2 text-right font-normal">Debit (₹)</th>
                      <th className="w-36 px-2 py-2 text-right font-normal">Credit (₹)</th>
                      <th className="w-10" />
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {fields.map((f, i) => {
                      const le = form.formState.errors.lines?.[i];
                      return (
                        <tr key={f.id} className="align-top">
                          <td className="px-2 py-1.5">
                            <Select value={lines?.[i]?.accountId ?? ''} onValueChange={(v) => form.setValue(`lines.${i}.accountId`, v, { shouldValidate: true })}>
                              <SelectTrigger aria-label={`Line ${i + 1} account`} aria-invalid={!!le?.accountId || undefined}>
                                <SelectValue placeholder="Choose an account" />
                              </SelectTrigger>
                              <SelectContent>
                                {options.map((a) => (
                                  <SelectItem key={a.id} value={a.id}>
                                    {a.code} · {a.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="px-2 py-1.5">
                            <Input type="number" step="0.01" min="0" aria-label={`Line ${i + 1} debit`} className="text-right" {...form.register(`lines.${i}.debit`, { setValueAs: (v) => (v === '' ? undefined : Number(v)) })} />
                          </td>
                          <td className="px-2 py-1.5">
                            <Input type="number" step="0.01" min="0" aria-label={`Line ${i + 1} credit`} className="text-right" {...form.register(`lines.${i}.credit`, { setValueAs: (v) => (v === '' ? undefined : Number(v)) })} />
                            {le?.credit && <p className="mt-1 text-xs text-destructive">{le.credit.message}</p>}
                          </td>
                          <td className="px-2 py-1.5">
                            <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove line ${i + 1}`} disabled={fields.length <= 2} onClick={() => remove(i)}>
                              <Trash />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="border-t text-sm">
                    <tr>
                      <td className="px-3 py-2">
                        <Button type="button" variant="ghost" size="sm" onClick={() => append({ accountId: '', debit: undefined, credit: undefined })}>
                          <Plus /> Add line
                        </Button>
                      </td>
                      <td className="px-3 py-2 text-right font-medium tabular">{formatCurrency(t.dr)}</td>
                      <td className="px-3 py-2 text-right font-medium tabular">{formatCurrency(t.cr)}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
              <p role="status" className={cn('text-[13px]', t.balanced ? 'text-success' : 'text-subtle')}>
                {t.balanced ? 'Debits equal credits. Ready to post.' : t.dr === 0 && t.cr === 0 ? 'Enter at least one debit and one credit.' : `Difference ${formatCurrency(Math.abs(t.diff))} on the ${t.diff > 0 ? 'credit' : 'debit'} side.`}
              </p>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!t.balanced} loading={post.isPending}>
                Post voucher
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

// ------------------------------------------------------------------ view one voucher
function VoucherView({ voucher, onClose }: { voucher: Voucher | null; onClose: () => void }) {
  const { can } = useCan();
  const [cancelling, setCancelling] = React.useState(false);
  const cancel = useFinanceMutation({ mutationFn: financeApi.cancelVoucher, success: (v) => `Voucher ${v.number} cancelled`, error: 'Could not cancel', onSuccess: () => { setCancelling(false); onClose(); } });
  return (
    <>
      <Dialog open={!!voucher} onOpenChange={(o) => !o && onClose()}>
        <DialogContent size="lg">
          {voucher && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {voucherTypeLabel(voucher.type)} voucher <span className="font-mono">{voucher.number}</span>
                </DialogTitle>
                <p className="mt-1 text-[13px] text-subtle">
                  {formatDate(voucher.date)} · {SOURCE_LABEL[voucher.source] ?? voucher.source} · by {voucher.createdBy ?? 'System'}
                  {voucher.status === 'CANCELLED' && ` · cancelled: ${voucher.cancelReason ?? ''}`}
                </p>
              </DialogHeader>
              <DialogBody className="pb-5">
                {voucher.narration && <p className="mb-3 text-sm">{voucher.narration}</p>}
                <table className="w-full text-sm" aria-label="Voucher lines">
                  <thead className="border-b text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="py-2 font-normal">Account</th>
                      <th className="py-2 text-right font-normal">Debit</th>
                      <th className="py-2 text-right font-normal">Credit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {voucher.lines.map((l) => (
                      <tr key={l.id}>
                        <td className="py-2">
                          <span className="font-mono text-xs text-muted-foreground">{l.accountCode}</span> {l.accountName}
                          {l.description && <span className="block text-xs text-muted-foreground">{l.description}</span>}
                        </td>
                        <td className="py-2 text-right tabular">{l.debit ? formatCurrency(l.debit) : ''}</td>
                        <td className="py-2 text-right tabular">{l.credit ? formatCurrency(l.credit) : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t font-medium">
                    <tr>
                      <td className="py-2">Total</td>
                      <td className="py-2 text-right tabular">{formatCurrency(voucher.amount)}</td>
                      <td className="py-2 text-right tabular">{formatCurrency(voucher.amount)}</td>
                    </tr>
                  </tfoot>
                </table>
                <p className="mt-3 text-xs text-muted-foreground">Recorded {formatDateTime(voucher.createdAt)}</p>
              </DialogBody>
              <DialogFooter className="sm:justify-start">
                <Button variant="secondary" asChild>
                  <Link href={`/finance/vouchers/${voucher.id}`}>
                    <Printer /> Print voucher
                  </Link>
                </Button>
                {voucher.status === 'POSTED' && voucher.source === 'MANUAL' && can('JOURNAL_POST') && (
                  <Button variant="ghost" onClick={() => setCancelling(true)}>
                    <Ban /> Cancel voucher
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      <CancelDialog
        open={cancelling}
        onOpenChange={setCancelling}
        title={`Cancel voucher ${voucher?.number ?? ''}?`}
        description="It stays in the day book marked cancelled and stops counting in every report."
        confirmLabel="Cancel voucher"
        pending={cancel.isPending}
        onConfirm={(reason) => voucher && cancel.mutate({ id: voucher.id, reason })}
      />
    </>
  );
}

// ------------------------------------------------------------------ day book
function VouchersContent() {
  const { can } = useCan();
  const search = useSearchParams();
  const [preset, setPreset] = React.useState<PresetKey>('thisMonth');
  const [range, setRange] = React.useState(() => presetRange('thisMonth'));
  const [type, setType] = React.useState<'ALL' | VoucherType>('ALL');
  const [includeCancelled, setIncludeCancelled] = React.useState(false);
  const [q, setQ] = React.useState('');
  const [page, setPage] = React.useState(0);
  const [entering, setEntering] = React.useState(false);
  const [viewing, setViewing] = React.useState<Voucher | null>(null);
  const openId = search.get('open');
  const linked = useQuery({ queryKey: ['finance', 'voucher', openId], queryFn: () => financeApi.voucher(openId!), enabled: !!openId });
  const [dismissedLinked, setDismissedLinked] = React.useState(false);
  const shown = viewing ?? (!dismissedLinked ? linked.data ?? null : null);

  const params = { ...range, type: type === 'ALL' ? undefined : type, includeCancelled, q: q || undefined, page, size: 25 };
  const list = useQuery({ queryKey: fk.vouchers(params), queryFn: () => financeApi.vouchers(params), placeholderData: (p) => p, enabled: can('REPORTS_VIEW') });

  const columns: Column<Voucher>[] = [
    { key: 'date', header: 'Date', cell: (v) => formatDate(v.date) },
    {
      key: 'number',
      header: 'Voucher',
      cell: (v) => (
        <button type="button" onClick={() => setViewing(v)} className="font-mono text-[13px] hover:underline">
          {v.number}
        </button>
      ),
    },
    { key: 'type', header: 'Type', cell: (v) => voucherTypeLabel(v.type) },
    {
      key: 'narration',
      header: 'Particulars',
      cell: (v) => (
        <div className="flex max-w-md flex-col">
          <span className="truncate">{v.narration ?? '—'}</span>
          <span className="truncate text-xs text-muted-foreground">{v.lines.map((l) => l.accountName).filter((x, i, a) => a.indexOf(x) === i).join(', ')}</span>
        </div>
      ),
    },
    { key: 'source', header: 'From', cell: (v) => <span className="text-subtle">{SOURCE_LABEL[v.source] ?? v.source}</span> },
    { key: 'status', header: 'Status', cell: (v) => (v.status === 'CANCELLED' ? <Badge tone="neutral">Cancelled</Badge> : <Badge tone="success">Posted</Badge>) },
    { key: 'amount', header: 'Amount', align: 'right', cell: (v) => <span className={cn('tabular', v.status === 'CANCELLED' && 'text-muted-foreground line-through')}>{formatCurrency(v.amount)}</span> },
  ];

  return (
    <>
      <PageHeader
        title="Vouchers and day book"
        description="Every entry in the books. Invoices, expenses and society billing create their vouchers automatically."
        actions={
          can('JOURNAL_POST') && (
            <Button onClick={() => setEntering(true)}>
              <NotebookPen /> New voucher
            </Button>
          )
        }
      />
      {can('REPORTS_VIEW') ? (
        <>
          <PeriodBar range={range} onRange={(r) => { setRange(r); setPage(0); }} preset={preset} onPreset={setPreset} />
          <Section flush>
            <Toolbar className="sm:items-end">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="v-type">Type</Label>
                <Select value={type} onValueChange={(v) => { setType(v as VoucherType | 'ALL'); setPage(0); }}>
                  <SelectTrigger id="v-type" className="sm:w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All types</SelectItem>
                    {VOUCHER_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex h-9 items-center gap-2">
                <Switch id="v-cancelled" checked={includeCancelled} onCheckedChange={(c) => { setIncludeCancelled(c); setPage(0); }} />
                <Label htmlFor="v-cancelled" className="font-normal">
                  Show cancelled
                </Label>
              </div>
              <SearchInput value={q} onChange={(v) => { setQ(v); setPage(0); }} placeholder="Number, narration, reference" label="Search vouchers" className="sm:ml-auto" />
            </Toolbar>
            <DataTable
              caption="Day book"
              columns={columns}
              rows={list.data?.content}
              getRowId={(v) => v.id}
              loading={list.isLoading}
              error={list.error}
              onRetry={list.refetch}
              empty={{ icon: NotebookPen, title: 'No vouchers in this period' }}
            />
            <Pagination page={page} totalPages={list.data?.totalPages ?? 0} totalElements={list.data?.totalElements} onPageChange={setPage} disabled={list.isFetching} />
          </Section>
        </>
      ) : (
        <Section>
          <p className="text-[13px] text-subtle">You can post vouchers. Viewing the day book needs the reports permission.</p>
        </Section>
      )}
      {entering && <VoucherEntry open={entering} onOpenChange={setEntering} />}
      <VoucherView
        voucher={shown}
        onClose={() => {
          setViewing(null);
          setDismissedLinked(true);
        }}
      />
    </>
  );
}

export function VouchersPage() {
  return (
    <Gate module="accounting">
      <React.Suspense>
        <VouchersContent />
      </React.Suspense>
    </Gate>
  );
}
