'use client';

/**
 * Record a payment received at the society office (cash, cheque, bank transfer) against a bill.
 * Uses POST /api/payments/record, which existed in v1 without a screen. The server updates the
 * bill status and posts the ledger entry; this dialog only collects and validates the input.
 */
import * as React from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FormDialog } from '@/components/shared/dialogs';
import { DefinitionList } from '@/components/shared/page';
import { NumberField, SelectField, TextField } from '@/components/ui/form';
import { formatCurrency, formatPeriod, toIsoDateTime } from '@/lib/format';
import { keys, useAppMutation } from '@/lib/query';
import type { Bill } from '@/types/api';
import { OFFLINE_PAYMENT_MODES, paymentsApi, referenceLabel, totalPaid, useBillPayments } from './api';

const nowLocal = () => toIsoDateTime(new Date()).slice(0, 16); // value for <input type="datetime-local">

const schema = z.object({
  amountPaid: z
    .number({ error: 'Enter the amount received' })
    .positive('Amount must be more than zero')
    .refine((v) => Math.abs(Math.round(v * 100) - v * 100) < 1e-6, 'Use at most two decimals'),
  paymentDate: z
    .string()
    .min(1, 'Enter when the payment was received')
    .refine((v) => new Date(v).getTime() <= Date.now() + 60_000, 'The payment date cannot be in the future'),
  paymentMode: z.string({ error: 'Choose how it was paid' }).min(1, 'Choose how it was paid'),
  transactionId: z.string().trim().max(100, 'Keep the reference under 100 characters').optional(),
  notes: z.string().trim().max(500, 'Keep notes under 500 characters').optional(),
});
type Values = z.infer<typeof schema>;

interface Props {
  bill: Bill | null | undefined;
  unitLabel?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RecordPaymentDialog({ bill, unitLabel, open, onOpenChange }: Props) {
  const payments = useBillPayments(open ? bill?.id : undefined);
  if (!bill) return null;
  const paidSoFar = totalPaid(payments.data);
  const amountDue = Number(bill.amountDue ?? 0);
  const outstanding = Math.max(Math.round((amountDue - paidSoFar) * 100) / 100, 0);
  return (
    // Remount once the bill's payments have loaded so the amount defaults to what is outstanding.
    <RecordPaymentForm
      key={`${bill.id}:${open}:${payments.isFetched}`}
      bill={bill}
      unitLabel={unitLabel}
      open={open}
      onOpenChange={onOpenChange}
      loading={open && payments.isLoading}
      amountDue={amountDue}
      paidSoFar={paidSoFar}
      outstanding={outstanding}
    />
  );
}

function RecordPaymentForm({
  bill,
  unitLabel,
  open,
  onOpenChange,
  loading,
  amountDue,
  paidSoFar,
  outstanding,
}: Omit<Props, 'bill'> & { bill: Bill; loading: boolean; amountDue: number; paidSoFar: number; outstanding: number }) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { amountPaid: outstanding || amountDue, paymentDate: nowLocal(), paymentMode: 'Cash', transactionId: '', notes: '' },
  });
  const mode = useWatch({ control: form.control, name: 'paymentMode' });
  const amount = useWatch({ control: form.control, name: 'amountPaid' });

  const record = useAppMutation({
    mutationFn: paymentsApi.record,
    success: (_p, v) => `Payment of ${formatCurrency(v.amountPaid)} recorded${unitLabel ? ` for ${unitLabel}` : ''}`,
    successDescription: (_p, v) => `${v.paymentMode}${v.transactionId ? ` · ${v.transactionId}` : ''}. The bill status and statement are updated.`,
    error: 'Could not record the payment',
    invalidate: [['payments'], ['billing'], ['ledger'], keys.dashboard.admin, keys.dashboard.staff, keys.dashboard.resident],
    onSuccess: () => onOpenChange(false),
  });

  const overpaying = typeof amount === 'number' && outstanding > 0 && amount > outstanding;

  return (
    <FormDialog<Values>
      open={open}
      onOpenChange={onOpenChange}
      title="Record payment"
      description={`${unitLabel ? `${unitLabel} · ` : ''}${formatPeriod(bill.billYear, bill.billMonth)} bill`}
      form={form}
      submitLabel="Record payment"
      pending={record.isPending}
      onSubmit={(v) =>
        record.mutate({
          billId: bill.id,
          amountPaid: v.amountPaid,
          paymentDate: `${v.paymentDate}:00`,
          paymentMode: v.paymentMode,
          transactionId: v.transactionId || undefined,
          notes: v.notes || undefined,
        })
      }
    >
      <div className="rounded-md border bg-raised/40 px-4 py-3">
        <DefinitionList
          columns={3}
          items={[
            { label: 'Bill amount', value: formatCurrency(amountDue) },
            { label: 'Paid so far', value: loading ? '…' : formatCurrency(paidSoFar) },
            { label: 'Outstanding', value: loading ? '…' : <span className="font-medium">{formatCurrency(outstanding)}</span> },
          ]}
        />
        <p className="mt-2 font-mono text-xs text-muted-foreground">{bill.billNumber}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField<Values>
          name="amountPaid"
          label="Amount received (₹)"
          required
          step="0.01"
          min="0"
          description={overpaying ? `More than the outstanding ${formatCurrency(outstanding)}. The full amount is credited to the resident’s statement.` : undefined}
        />
        <SelectField<Values> name="paymentMode" label="Paid by" required options={OFFLINE_PAYMENT_MODES.map((m) => ({ value: m, label: m }))} />
        <TextField<Values> name="paymentDate" label="Received on" type="datetime-local" required max={nowLocal()} />
        <TextField<Values> name="transactionId" label={referenceLabel(mode)} placeholder={mode === 'Cheque' ? 'e.g. 004512' : undefined} />
      </div>
      <TextField<Values> name="notes" label="Notes" placeholder="Bank, branch, who paid" />
    </FormDialog>
  );
}
