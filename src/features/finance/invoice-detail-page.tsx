'use client';

/** One invoice: the document, its status and receipts, and the actions the user is allowed to take. */
import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Ban, HandCoins, Pencil, Send, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/shared/dialogs';
import { DefinitionList, ErrorState, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { formatCurrency, formatDate } from '@/lib/format';
import { DocumentActions } from '@/features/billing/bill-document';
import { financeApi, fk, useCan, useFinanceMutation, useFinanceSettings } from './api';
import { Gate } from './components';
import { CancelDialog, SettleDialog } from './dialogs';
import { InvoiceDocument } from './invoice-document';
import { InvoiceStatusBadge } from './invoices-page';

function Detail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { can, me } = useCan();
  const settings = useFinanceSettings();
  const q = useQuery({ queryKey: fk.invoice(id), queryFn: () => financeApi.invoice(id) });
  const [receiving, setReceiving] = React.useState(false);
  const [cancelling, setCancelling] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const issue = useFinanceMutation({ mutationFn: financeApi.issueInvoice, success: (i) => `Invoice ${i.number} issued`, successDescription: 'It is posted to the books.', error: 'Could not issue the invoice' });
  const receive = useFinanceMutation({
    mutationFn: financeApi.receive,
    success: (_i, v) => `Receipt of ${formatCurrency(v.body.amount)} recorded`,
    error: 'Could not record the receipt',
    onSuccess: () => setReceiving(false),
  });
  const cancel = useFinanceMutation({ mutationFn: financeApi.cancelInvoice, success: (i) => `Invoice ${i.number} cancelled`, successDescription: 'Its voucher no longer counts in any report.', error: 'Could not cancel', onSuccess: () => setCancelling(false) });
  const del = useFinanceMutation({ mutationFn: financeApi.deleteInvoice, success: 'Draft deleted', error: 'Could not delete the draft', onSuccess: () => router.push('/finance/invoices') });

  if (q.error) return <Section><ErrorState error={q.error} onRetry={q.refetch} /></Section>;
  if (!q.data) return <Section><LoadingRows rows={8} /></Section>;
  const inv = q.data;
  const open = inv.status === 'ISSUED' || inv.status === 'PARTIALLY_PAID';
  const canIssue = me?.invoiceApprovalRequired ? can('INVOICE_APPROVE') : can('INVOICE_CREATE');

  return (
    <>
      <PageHeader
        title={inv.status === 'DRAFT' ? 'Draft invoice' : `Invoice ${inv.number}`}
        description={`${inv.party.name} · ${formatDate(inv.date)}`}
        back={{ href: '/finance/invoices', label: 'Invoices' }}
        actions={
          <>
            {inv.status === 'DRAFT' && can('INVOICE_CREATE') && (
              <>
                <Button variant="ghost" onClick={() => setDeleting(true)}>
                  <Trash /> Delete draft
                </Button>
                <Button variant="secondary" asChild>
                  <Link href={`/finance/invoices/${inv.id}/edit`}>
                    <Pencil /> Edit
                  </Link>
                </Button>
              </>
            )}
            {inv.status === 'DRAFT' && canIssue && (
              <Button onClick={() => issue.mutate(inv.id)} loading={issue.isPending}>
                {!issue.isPending && <Send />} {me?.invoiceApprovalRequired ? 'Approve and issue' : 'Issue invoice'}
              </Button>
            )}
            {open && can('PAYMENT_RECORD') && (
              <Button onClick={() => setReceiving(true)}>
                <HandCoins /> Record receipt
              </Button>
            )}
            {inv.status !== 'CANCELLED' && inv.status !== 'DRAFT' && inv.amountPaid === 0 && can('INVOICE_APPROVE') && (
              <Button variant="ghost" onClick={() => setCancelling(true)}>
                <Ban /> Cancel invoice
              </Button>
            )}
          </>
        }
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Section flush className="bg-raised/40">
          <div className="p-4 sm:p-6">
            <InvoiceDocument invoice={inv} settings={settings.data} />
          </div>
          <div className="no-print flex justify-start border-t bg-card px-5 py-3">
            <DocumentActions elementId="invoice-document" fileName={`Invoice-${inv.number.replace(/[/\\]/g, '-')}.pdf`} />
          </div>
        </Section>
        <div className="no-print flex flex-col gap-6">
          <Section title="Status">
            <div className="mb-4">
              <InvoiceStatusBadge invoice={inv} />
            </div>
            <DefinitionList
              columns={1}
              items={[
                { label: 'Total', value: formatCurrency(inv.total) },
                { label: 'Received', value: formatCurrency(inv.amountPaid) },
                { label: 'Balance', value: <span className="font-medium">{formatCurrency(inv.status === 'CANCELLED' ? 0 : inv.balance)}</span> },
                { label: 'Due', value: formatDate(inv.dueDate) },
                { label: 'Raised by', value: inv.createdBy ?? '—' },
                ...(inv.issuedBy ? [{ label: 'Issued by', value: inv.issuedBy }] : []),
              ]}
            />
            {inv.voucherId && can('REPORTS_VIEW') && (
              <p className="mt-4 text-[13px]">
                <Link href={`/finance/vouchers?open=${inv.voucherId}`} className="text-primary hover:underline">
                  View the sales voucher
                </Link>
              </p>
            )}
          </Section>
          <Section title="Receipts" flush>
            {inv.receipts.length === 0 ? (
              <p className="px-5 py-4 text-[13px] text-muted-foreground">No money received yet.</p>
            ) : (
              <ul className="divide-y">
                {inv.receipts.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 px-5 py-3 text-[13px]">
                    <div>
                      <p>{formatDate(r.date)} · {r.accountName}</p>
                      <p className="text-xs text-muted-foreground">{[r.mode, r.reference].filter(Boolean).join(' · ') || '—'}</p>
                    </div>
                    <span className="tabular">{formatCurrency(r.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>

      <SettleDialog
        open={receiving}
        onOpenChange={setReceiving}
        title="Record receipt"
        description={`${inv.number} · ${inv.party.name}`}
        balance={inv.balance}
        minDate={inv.date}
        submitLabel="Record receipt"
        pending={receive.isPending}
        onSubmit={(body) => receive.mutate({ id: inv.id, body })}
      />
      <CancelDialog
        open={cancelling}
        onOpenChange={setCancelling}
        title={`Cancel invoice ${inv.number}?`}
        description="The invoice stays on record as cancelled and its sales voucher stops counting in every report."
        confirmLabel="Cancel invoice"
        pending={cancel.isPending}
        onConfirm={(reason) => cancel.mutate({ id: inv.id, reason })}
      />
      <ConfirmDialog open={deleting} onOpenChange={setDeleting} title="Delete this draft?" description="Drafts are not in the books, so nothing else changes." confirmLabel="Delete draft" pending={del.isPending} onConfirm={() => del.mutate(inv.id)} />
    </>
  );
}

export function InvoiceDetailPage() {
  return (
    <Gate permission="FINANCE_VIEW" module="invoicing">
      <Detail />
    </Gate>
  );
}
