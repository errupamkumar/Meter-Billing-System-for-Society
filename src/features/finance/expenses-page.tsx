'use client';

/**
 * Expenses: one short form for anything the society spends. Paid now (choose cash or bank) or a
 * vendor bill to pay later (accounts payable). GST is added from the rate.
 */
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Ban, HandCoins, Plus, ReceiptText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge, Label, type BadgeTone } from '@/components/ui/primitives';
import { NumberField, SelectField, TextareaField, TextField } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DataTable, SearchInput, Toolbar, matchesQuery, type Column } from '@/components/shared/data-table';
import { FormDialog } from '@/components/shared/dialogs';
import { PageHeader, Section } from '@/components/shared/page';
import { RowActions } from '@/components/shared/row-actions';
import { csvFileName, downloadCsv, toCsv } from '@/lib/csv';
import { formatCurrency, formatDate, toIsoDate } from '@/lib/format';
import {
  financeApi,
  fk,
  isCashOrBank,
  isExpenseTarget,
  useAccounts,
  useCan,
  useFinanceMutation,
  useFinanceSettings,
  useParties,
  type Expense,
  type ExpenseStatus,
} from './api';
import { Amount, Gate } from './components';
import { CancelDialog, PartyDialog, SettleDialog } from './dialogs';

const STATUS: Record<ExpenseStatus | 'OVERDUE', { label: string; tone: BadgeTone }> = {
  UNPAID: { label: 'To pay', tone: 'info' },
  PARTIALLY_PAID: { label: 'Part paid', tone: 'warning' },
  PAID: { label: 'Paid', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  OVERDUE: { label: 'Overdue', tone: 'danger' },
};

const UNPAID = '__unpaid__';
const schema = z
  .object({
    date: z.string().min(1, 'Enter the date'),
    accountId: z.string({ error: 'Choose a category' }).min(1, 'Choose a category'),
    description: z.string().trim().min(2, 'Describe the expense'),
    amount: z.number({ error: 'Enter the amount' }).positive('Amount must be more than zero'),
    taxRate: z.number({ error: 'Enter the GST rate (0 if none)' }).min(0).max(100),
    paidFrom: z.string().min(1, 'Choose how it was paid'),
    vendorId: z.string().nullable().optional(),
    dueDate: z.string().optional(),
    reference: z.string().max(80).optional(),
    notes: z.string().max(1000).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.paidFrom === UNPAID && !v.vendorId) ctx.addIssue({ code: 'custom', path: ['vendorId'], message: 'Choose the vendor you owe' });
  });
type Values = z.infer<typeof schema>;

function ExpenseDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const accounts = useAccounts();
  const parties = useParties();
  const settings = useFinanceSettings();
  const { can } = useCan();
  const [vendorOpen, setVendorOpen] = React.useState(false);
  const all = accounts.data ?? [];
  const categories = all.filter((a) => isExpenseTarget(a) && a.active).map((a) => ({ value: a.id, label: `${a.name} · ${a.groupLabel}` }));
  const cash = all.filter((a) => isCashOrBank(a) && a.active);
  const vendors = (parties.data ?? []).filter((p) => p.type !== 'CUSTOMER' && p.active).map((p) => ({ value: p.id, label: p.name }));
  const limit = Number(settings.data?.expenseApprovalLimit ?? 0);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { date: toIsoDate(new Date()), accountId: '', description: '', amount: undefined as unknown as number, taxRate: 0, paidFrom: cash.find((a) => a.systemKey === 'BANK')?.id ?? '', vendorId: null, dueDate: '', reference: '', notes: '' },
  });
  const paidFrom = useWatch({ control: form.control, name: 'paidFrom' });
  const amount = useWatch({ control: form.control, name: 'amount' }) || 0;
  const rate = useWatch({ control: form.control, name: 'taxRate' }) || 0;
  const tax = Math.round(amount * rate) / 100;
  const total = Math.round((amount + tax) * 100) / 100;
  const needsApproval = limit > 0 && total > limit && !can('EXPENSE_APPROVE');

  const create = useFinanceMutation({
    mutationFn: financeApi.createExpense,
    success: (e) => `Expense ${e.number} recorded`,
    successDescription: (e) => (e.status === 'PAID' ? `${formatCurrency(e.total)} paid.` : `${formatCurrency(e.total)} owed to ${e.vendorName}.`),
    error: 'Could not record the expense',
    onSuccess: () => {
      onOpenChange(false);
      form.reset();
    },
  });

  return (
    <>
      <FormDialog<Values>
        open={open}
        onOpenChange={onOpenChange}
        size="lg"
        title="Record an expense"
        description="What was it, how much, and how was it paid?"
        form={form}
        submitLabel="Record expense"
        pending={create.isPending}
        onSubmit={(v) =>
          create.mutate({
            date: v.date,
            accountId: v.accountId,
            description: v.description,
            amount: v.amount,
            taxRate: v.taxRate,
            vendorId: v.vendorId || null,
            paidFromAccountId: v.paidFrom === UNPAID ? null : v.paidFrom,
            dueDate: v.paidFrom === UNPAID && v.dueDate ? v.dueDate : null,
            reference: v.reference || null,
            notes: v.notes || null,
          })
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField<Values> name="accountId" label="Category" required options={categories} placeholder={accounts.isLoading ? 'Loading' : 'Select'} />
          <TextField<Values> name="date" label="Date" type="date" required />
        </div>
        <TextField<Values> name="description" label="Description" required placeholder="Pump repair, Tower B" />
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField<Values> name="amount" label="Amount before GST (₹)" required step="0.01" min="0" />
          <NumberField<Values> name="taxRate" label="GST %" required step="0.01" min="0" max="100" />
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium">Total</span>
            <p className="flex h-9 items-center text-base font-medium tabular" aria-live="polite">
              {formatCurrency(total)}
            </p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField<Values>
            name="paidFrom"
            label="Paid from"
            required
            options={[...cash.map((a) => ({ value: a.id, label: a.name })), { value: UNPAID, label: 'Not paid yet (vendor bill)' }]}
          />
          <div className="flex items-end gap-2">
            <SelectField<Values> name="vendorId" label="Vendor" required={paidFrom === UNPAID} emptyOption="No vendor" options={vendors} className="min-w-0 flex-1" />
            {can('PARTY_MANAGE') && (
              <Button type="button" variant="secondary" onClick={() => setVendorOpen(true)}>
                New
              </Button>
            )}
          </div>
          {paidFrom === UNPAID && <TextField<Values> name="dueDate" label="Pay by" type="date" description={`Default: ${settings.data?.defaultDueDays ?? 15} days after the bill date`} />}
          <TextField<Values> name="reference" label="Vendor bill or receipt number" />
        </div>
        <TextareaField<Values> name="notes" label="Notes" rows={2} />
        {needsApproval && (
          <p role="alert" className="text-[13px] text-destructive">
            Expenses above {formatCurrency(limit)} need someone with expense approval rights. Ask an accountant or admin to record it.
          </p>
        )}
      </FormDialog>
      <PartyDialog open={vendorOpen} onOpenChange={setVendorOpen} defaultType="VENDOR" onSaved={(p) => form.setValue('vendorId', p.id, { shouldValidate: true })} />
    </>
  );
}

function ExpensesContent() {
  const { can } = useCan();
  const accounts = useAccounts();
  const [status, setStatus] = React.useState('ALL');
  const [category, setCategory] = React.useState('ALL');
  const [query, setQuery] = React.useState('');
  const [adding, setAdding] = React.useState(false);
  const [paying, setPaying] = React.useState<Expense | null>(null);
  const [cancelling, setCancelling] = React.useState<Expense | null>(null);
  const params = { status: status === 'ALL' ? undefined : status, accountId: category === 'ALL' ? undefined : category };
  const list = useQuery({ queryKey: fk.expenses(params), queryFn: () => financeApi.expenses(params) });
  const rows = (list.data ?? []).filter((e) => matchesQuery(query, e.number, e.description, e.vendorName, e.reference, e.accountName));
  const categories = (accounts.data ?? []).filter(isExpenseTarget);

  const pay = useFinanceMutation({ mutationFn: financeApi.payExpense, success: (e) => `Payment recorded for ${e.number}`, error: 'Could not record the payment', onSuccess: () => setPaying(null) });
  const cancel = useFinanceMutation({ mutationFn: financeApi.cancelExpense, success: (e) => `Expense ${e.number} cancelled`, error: 'Could not cancel', onSuccess: () => setCancelling(null) });

  const columns: Column<Expense>[] = [
    { key: 'date', header: 'Date', cell: (e) => formatDate(e.date) },
    {
      key: 'desc',
      header: 'Expense',
      cell: (e) => (
        <div className="flex flex-col">
          <span className="font-medium">{e.description}</span>
          <span className="text-xs text-muted-foreground">
            <span className="font-mono">{e.number}</span> · {e.accountName}
          </span>
        </div>
      ),
    },
    { key: 'vendor', header: 'Vendor', cell: (e) => e.vendorName ?? <span className="text-muted-foreground">—</span> },
    { key: 'status', header: 'Status', cell: (e) => { const s = e.overdue ? STATUS.OVERDUE : STATUS[e.status]; return <Badge tone={s.tone}>{s.label}</Badge>; } },
    { key: 'total', header: 'Total', align: 'right', cell: (e) => <Amount value={e.total} /> },
    { key: 'balance', header: 'To pay', align: 'right', cell: (e) => (e.balance > 0 && e.status !== 'CANCELLED' ? <Amount value={e.balance} className="font-medium" /> : <span className="text-muted-foreground">—</span>) },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (e) => (
        <RowActions
          label={`Actions for ${e.number}`}
          actions={[
            { label: 'Record payment', icon: HandCoins, hidden: !(e.status === 'UNPAID' || e.status === 'PARTIALLY_PAID') || !can('PAYMENT_RECORD'), onSelect: () => setPaying(e) },
            { label: 'Cancel expense', icon: Ban, destructive: true, hidden: e.status === 'CANCELLED' || !can('EXPENSE_APPROVE'), onSelect: () => setCancelling(e) },
          ]}
        />
      ),
    },
  ];

  const total = rows.filter((e) => e.status !== 'CANCELLED').reduce((s, e) => s + e.total, 0);
  const exportCsv = () =>
    downloadCsv(
      csvFileName('expenses'),
      toCsv(rows, [
        { header: 'Number', value: (e) => e.number },
        { header: 'Date', value: (e) => e.date },
        { header: 'Category', value: (e) => e.accountName },
        { header: 'Description', value: (e) => e.description },
        { header: 'Vendor', value: (e) => e.vendorName },
        { header: 'Amount', value: (e) => e.amount },
        { header: 'GST', value: (e) => e.taxAmount },
        { header: 'Total', value: (e) => e.total },
        { header: 'Paid', value: (e) => e.amountPaid },
        { header: 'Status', value: (e) => STATUS[e.status].label },
        { header: 'Reference', value: (e) => e.reference },
      ]),
    );

  return (
    <>
      <PageHeader
        title="Expenses"
        description="Everything the society spends, paid now or owed to vendors."
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}>
              Export CSV
            </Button>
            {can('EXPENSE_CREATE') && (
              <Button onClick={() => setAdding(true)}>
                <Plus /> Record expense
              </Button>
            )}
          </>
        }
      />
      <Section flush>
        <Toolbar className="sm:items-end">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="exp-status">Show</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="exp-status" className="sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[
                  ['ALL', 'All expenses'],
                  ['OPEN', 'To pay'],
                  ['OVERDUE', 'Overdue'],
                  ['PAID', 'Paid'],
                  ['CANCELLED', 'Cancelled'],
                ].map(([v, l]) => (
                  <SelectItem key={v} value={v}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="exp-cat">Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger id="exp-cat" className="sm:w-60">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All categories</SelectItem>
                {categories.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <SearchInput value={query} onChange={setQuery} placeholder="Description, vendor or number" label="Search expenses" className="sm:ml-auto" />
        </Toolbar>
        <DataTable
          caption="Expenses"
          columns={columns}
          rows={rows}
          getRowId={(e) => e.id}
          loading={list.isLoading}
          error={list.error}
          onRetry={list.refetch}
          empty={{ icon: ReceiptText, title: list.data?.length ? 'No expenses match' : 'No expenses yet', description: 'Record electricity, security, repairs and any other spending here.' }}
        />
        {rows.length > 0 && (
          <div className="flex justify-end border-t px-5 py-3 text-[13px] text-subtle">
            Total shown <span className="ml-3 font-medium text-foreground tabular">{formatCurrency(total)}</span>
          </div>
        )}
      </Section>
      {adding && <ExpenseDialog open={adding} onOpenChange={setAdding} />}
      {paying && (
        <SettleDialog
          open={!!paying}
          onOpenChange={(o) => !o && setPaying(null)}
          title="Pay vendor"
          description={`${paying.number} · ${paying.vendorName ?? ''}`}
          balance={paying.balance}
          minDate={paying.date}
          submitLabel="Record payment"
          pending={pay.isPending}
          onSubmit={(body) => pay.mutate({ id: paying.id, body })}
        />
      )}
      <CancelDialog
        open={!!cancelling}
        onOpenChange={(o) => !o && setCancelling(null)}
        title={`Cancel expense ${cancelling?.number ?? ''}?`}
        description="The expense and any payments made against it stop counting in the books."
        confirmLabel="Cancel expense"
        pending={cancel.isPending}
        onConfirm={(reason) => cancelling && cancel.mutate({ id: cancelling.id, reason })}
      />
    </>
  );
}

export function ExpensesPage() {
  return (
    <Gate permission="FINANCE_VIEW" module="expenses">
      <ExpensesContent />
    </Gate>
  );
}
