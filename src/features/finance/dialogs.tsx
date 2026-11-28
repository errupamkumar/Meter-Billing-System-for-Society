'use client';

/** Dialogs shared across finance screens: receipt/payment, customer/vendor, cancel with a reason. */
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FormDialog } from '@/components/shared/dialogs';
import { NumberField, SelectField, TextareaField, TextField } from '@/components/ui/form';
import { formatCurrency, toIsoDate } from '@/lib/format';
import { financeApi, isCashOrBank, SETTLEMENT_MODES, useAccounts, useFinanceMutation, type Party, type PartyType, type SettleRequest } from './api';

// ------------------------------------------------------------------ receipt / payment
const settleSchema = z.object({
  date: z.string().min(1, 'Enter the date'),
  amount: z.number({ error: 'Enter the amount' }).positive('Amount must be more than zero'),
  accountId: z.string({ error: 'Choose the cash or bank account' }).min(1, 'Choose the cash or bank account'),
  mode: z.string().optional(),
  reference: z.string().max(120).optional(),
});
type SettleValues = z.infer<typeof settleSchema>;

export function SettleDialog({
  open,
  onOpenChange,
  title,
  description,
  balance,
  minDate,
  submitLabel,
  onSubmit,
  pending,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description: string;
  balance: number;
  minDate: string;
  submitLabel: string;
  onSubmit: (body: SettleRequest) => void;
  pending?: boolean;
}) {
  const accounts = useAccounts();
  const cash = (accounts.data ?? []).filter((a) => isCashOrBank(a) && a.active);
  return (
    <SettleForm
      key={`${open}:${balance}:${cash.length}`}
      {...{ open, onOpenChange, title, description, balance, minDate, submitLabel, onSubmit, pending }}
      cash={cash.map((a) => ({ value: a.id, label: `${a.name} · ${a.code}` }))}
      defaultAccount={cash.find((a) => a.systemKey === 'BANK')?.id ?? cash[0]?.id}
    />
  );
}

function SettleForm({
  open,
  onOpenChange,
  title,
  description,
  balance,
  minDate,
  submitLabel,
  onSubmit,
  pending,
  cash,
  defaultAccount,
}: Parameters<typeof SettleDialog>[0] & { cash: { value: string; label: string }[]; defaultAccount?: string }) {
  const form = useForm<SettleValues>({
    resolver: zodResolver(
      settleSchema
        .refine((v) => v.amount <= balance + 0.001, { path: ['amount'], message: `The balance is ${formatCurrency(balance)}` })
        .refine((v) => v.date >= minDate, { path: ['date'], message: 'Cannot be before the document date' }),
    ),
    defaultValues: { date: toIsoDate(new Date()), amount: balance, accountId: defaultAccount ?? '', mode: 'Bank transfer', reference: '' },
  });
  return (
    <FormDialog<SettleValues>
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      form={form}
      submitLabel={submitLabel}
      pending={pending}
      onSubmit={(v) => onSubmit({ date: v.date, amount: v.amount, accountId: v.accountId, mode: v.mode || null, reference: v.reference || null })}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField<SettleValues> name="amount" label="Amount (₹)" required step="0.01" min="0" description={`Balance ${formatCurrency(balance)}`} />
        <TextField<SettleValues> name="date" label="Date" type="date" required min={minDate} />
        <SelectField<SettleValues> name="accountId" label="Cash or bank account" required options={cash} />
        <SelectField<SettleValues> name="mode" label="Mode" options={SETTLEMENT_MODES.map((m) => ({ value: m, label: m }))} />
      </div>
      <TextField<SettleValues> name="reference" label="Reference" placeholder="UTR, cheque number or receipt number" />
    </FormDialog>
  );
}

// ------------------------------------------------------------------ customer / vendor
const partySchema = z.object({
  name: z.string().trim().min(2, 'Enter the name'),
  type: z.enum(['CUSTOMER', 'VENDOR', 'BOTH']),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^$|^[0-9A-Z]{15}$/, 'GSTIN has 15 capital letters and digits')
    .optional(),
  email: z.string().trim().email('Enter a valid email').or(z.literal('')).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(500).optional(),
});
type PartyValues = z.infer<typeof partySchema>;

export const PARTY_TYPES: { value: PartyType; label: string }[] = [
  { value: 'CUSTOMER', label: 'Customer' },
  { value: 'VENDOR', label: 'Vendor' },
  { value: 'BOTH', label: 'Customer and vendor' },
];

export function PartyDialog({
  open,
  onOpenChange,
  party,
  defaultType = 'CUSTOMER',
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  party?: Party | null;
  defaultType?: PartyType;
  onSaved?: (p: Party) => void;
}) {
  return <PartyForm key={`${open}:${party?.id ?? 'new'}`} {...{ open, onOpenChange, party, defaultType, onSaved }} />;
}

function PartyForm({ open, onOpenChange, party, defaultType = 'CUSTOMER', onSaved }: Parameters<typeof PartyDialog>[0]) {
  const form = useForm<PartyValues>({
    resolver: zodResolver(partySchema),
    defaultValues: {
      name: party?.name ?? '',
      type: party?.type ?? defaultType,
      gstin: party?.gstin ?? '',
      email: party?.email ?? '',
      phone: party?.phone ?? '',
      address: party?.address ?? '',
    },
  });
  const save = useFinanceMutation({
    mutationFn: financeApi.saveParty,
    success: (p) => (party ? `${p.name} updated` : `${p.name} added`),
    error: 'Could not save',
    onSuccess: (p) => {
      onOpenChange(false);
      onSaved?.(p);
    },
  });
  return (
    <FormDialog<PartyValues>
      open={open}
      onOpenChange={onOpenChange}
      title={party ? `Edit ${party.name}` : defaultType === 'VENDOR' ? 'New vendor' : 'New customer'}
      form={form}
      submitLabel={party ? 'Save changes' : 'Add'}
      pending={save.isPending}
      onSubmit={(v) => save.mutate({ id: party?.id, ...v, gstin: v.gstin || null, email: v.email || null, phone: v.phone || null, address: v.address || null, active: true })}
    >
      <TextField<PartyValues> name="name" label="Name" required placeholder="Sharma Caterers" />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField<PartyValues> name="type" label="Type" required options={PARTY_TYPES} />
        <TextField<PartyValues> name="gstin" label="GSTIN" placeholder="20AAACS1234F1Z5" />
        <TextField<PartyValues> name="email" label="Email" type="email" />
        <TextField<PartyValues> name="phone" label="Phone" />
      </div>
      <TextareaField<PartyValues> name="address" label="Address" rows={2} />
    </FormDialog>
  );
}

// ------------------------------------------------------------------ cancel with a reason
const cancelSchema = z.object({ reason: z.string().trim().min(3, 'Say why, so the audit trail is clear') });
type CancelValues = z.infer<typeof cancelSchema>;

export function CancelDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pending,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  pending?: boolean;
  onConfirm: (reason: string) => void;
}) {
  const form = useForm<CancelValues>({ resolver: zodResolver(cancelSchema), defaultValues: { reason: '' } });
  React.useEffect(() => {
    if (!open) form.reset({ reason: '' });
  }, [open, form]);
  return (
    <FormDialog<CancelValues> open={open} onOpenChange={onOpenChange} title={title} description={description} form={form} submitLabel={confirmLabel} pending={pending} onSubmit={(v) => onConfirm(v.reason)}>
      <TextareaField<CancelValues> name="reason" label="Reason" required rows={2} placeholder="Raised to the wrong customer" />
    </FormDialog>
  );
}
