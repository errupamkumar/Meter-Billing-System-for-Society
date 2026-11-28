'use client';

/**
 * Resident payment. Bill selection and the Razorpay order/checkout/verify sequence are unchanged
 * from v1. v1's unused card form and mock `processPayment` service were dead code and are removed.
 */
import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { CircleCheck, CreditCard, Lock, Receipt } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/shared/data-table';
import { EmptyState, ErrorState, IdTag, LoadingRows, PageHeader, Section, shortId } from '@/components/shared/page';
import { ReceiptDialog } from './receipt';
import { BILL_STATUS, StatusBadge } from '@/components/shared/status';
import { formatCurrency, formatDate, formatPeriod, parseDate, toNumber } from '@/lib/format';
import { getErrorMessage } from '@/lib/api/errors';
import { notify } from '@/lib/notify';
import { keys } from '@/lib/query';
import { site } from '@/config/site';
import type { Payment } from '@/types/api';
import { useMyBills } from '@/features/billing/api';
import { loadRazorpay, paymentsApi, useMyPayments } from './api';
import { pickBillToPay } from './bill-selection';

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}
type RazorpayCtor = new (options: Record<string, unknown>) => { open: () => void };

function PaymentContent() {
  const params = useSearchParams();
  const billIdParam = params.get('billId');
  const amountParam = params.get('amount');
  const qc = useQueryClient();
  const bills = useMyBills();
  const payments = useMyPayments();
  const [processing, setProcessing] = React.useState(false);
  const [paidTxn, setPaidTxn] = React.useState<string | null>(null);
  const [failure, setFailure] = React.useState<string | null>(null);
  const [receipt, setReceipt] = React.useState<Payment | null>(null);
  const billById = new Map((bills.data ?? []).map((b) => [b.id, b]));

  const bill = React.useMemo(() => (bills.data ? pickBillToPay(bills.data, billIdParam, amountParam) : null), [bills.data, billIdParam, amountParam]);

  React.useEffect(() => {
    if (bills.data && billIdParam && amountParam && !bill) notify.error('Bill not found', 'That bill was not found or cannot be paid.');
  }, [bills.data, billIdParam, amountParam, bill]);

  const payOnline = async () => {
    if (!bill) return;
    setProcessing(true);
    setFailure(null);
    try {
      const order = await paymentsApi.createOrder(bill.id);
      if (!order.enabled) {
        notify.info('Online payment is not available', 'Online payments are not enabled for your society yet. Please pay at the society office.');
        setProcessing(false);
        return;
      }
      if (!(await loadRazorpay())) {
        notify.error('Could not load the payment window', 'Check your connection and try again.');
        setProcessing(false);
        return;
      }
      const Razorpay = (window as unknown as { Razorpay: RazorpayCtor }).Razorpay;
      new Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: site.name,
        description: `Bill ${order.billNumber ?? bill.billNumber}`,
        theme: { color: '#0f766e' },
        handler: async (resp: RazorpayResponse) => {
          try {
            await paymentsApi.verify({
              billId: bill.id,
              razorpayOrderId: resp.razorpay_order_id,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            });
            setPaidTxn(resp.razorpay_payment_id);
            notify.success('Payment received', `Transaction ${resp.razorpay_payment_id}`);
            await Promise.all([
              qc.invalidateQueries({ queryKey: keys.billing.myBills }),
              qc.invalidateQueries({ queryKey: keys.payments.mine }),
              qc.invalidateQueries({ queryKey: keys.dashboard.resident }),
            ]);
          } catch (e) {
            setFailure(getErrorMessage(e, 'Verification failed.'));
            notify.error('Payment verification failed', getErrorMessage(e));
          } finally {
            setProcessing(false);
          }
        },
        modal: { ondismiss: () => setProcessing(false) },
      }).open();
    } catch (e) {
      notify.error('Could not start the payment', getErrorMessage(e));
      setProcessing(false);
    }
  };

  const recent = [...(payments.data ?? [])].sort((a, b) => (parseDate(b.paymentDate)?.getTime() ?? 0) - (parseDate(a.paymentDate)?.getTime() ?? 0)).slice(0, 5);
  const columns: Column<Payment>[] = [
    { key: 'date', header: 'Date', cell: (p) => formatDate(p.paymentDate) },
    { key: 'amount', header: 'Amount', align: 'right', cell: (p) => <span className="font-medium">{formatCurrency(p.amountPaid)}</span> },
    { key: 'mode', header: 'Mode', cell: (p) => p.paymentMode ?? '—' },
    { key: 'ref', header: 'Reference', cell: (p) => (p.transactionId ? <span className="font-mono text-xs">{p.transactionId}</span> : '—') },
    {
      key: 'bill',
      header: 'Bill',
      cell: (p) => {
        const b = billById.get(p.billId);
        return b ? <span className="text-subtle">{formatPeriod(b.billYear, b.billMonth)}</span> : <IdTag title={p.billId}>{shortId(p.billId)}</IdTag>;
      },
    },
    {
      key: 'receipt',
      header: <span className="sr-only">Receipt</span>,
      align: 'right',
      cell: (p) => (
        <Button variant="ghost" size="sm" onClick={() => setReceipt(p)} aria-label={`Receipt for ${formatCurrency(p.amountPaid)} on ${formatDate(p.paymentDate)}`}>
          <Receipt /> Receipt
        </Button>
      ),
    },
  ];

  if (bills.isLoading) return <Section><LoadingRows rows={4} /></Section>;
  if (bills.error) return <Section><ErrorState error={bills.error} onRetry={bills.refetch} /></Section>;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <Section title={bill ? `${formatPeriod(bill.billYear, bill.billMonth)} bill` : 'Nothing to pay'}>
        {paidTxn ? (
          <div className="flex flex-col items-start gap-3">
            <CircleCheck className="size-6 text-success" strokeWidth={1.5} />
            <p className="text-sm font-medium">Payment received</p>
            <p className="text-[13px] text-subtle">
              Transaction <span className="font-mono">{paidTxn}</span>. Your bill status updates in a moment.
            </p>
            <Button variant="secondary" asChild>
              <Link href="/user/dashboard">Back to overview</Link>
            </Button>
          </div>
        ) : bill ? (
          <div className="flex flex-col gap-5">
            <div>
              <p className="text-[13px] text-subtle">Amount due</p>
              <p className="mt-1 text-[32px] leading-9 font-medium tabular">{formatCurrency(bill.amountDue)}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[13px] text-subtle">
                <StatusBadge map={BILL_STATUS} value={bill.status} />
                <span>Due {formatDate(bill.dueDate)}</span>
                <span className="font-mono text-xs">{bill.billNumber}</span>
              </div>
            </div>
            {failure && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">{failure}</p>}
            <Button size="lg" onClick={() => void payOnline()} loading={processing} className="w-full sm:w-auto">
              {!processing && <CreditCard />} Pay {formatCurrency(toNumber(bill.amountDue))} online
            </Button>
            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <Lock className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.5} />
              You complete payment in Razorpay’s secure window (UPI, cards, net banking). If online payment is not enabled for your society you will be told to pay at the office.
            </p>
          </div>
        ) : (
          <EmptyState
            className="py-6"
            icon={CircleCheck}
            title="You have no outstanding bills"
            action={
              <Button variant="secondary" asChild>
                <Link href="/user/bills">View bills</Link>
              </Button>
            }
          />
        )}
      </Section>
      <Section title="Recent payments" description="Your last five payments" flush>
        <DataTable
          caption="Recent payments"
          columns={columns}
          rows={recent}
          getRowId={(p) => p.id}
          loading={payments.isLoading}
          error={payments.error}
          onRetry={payments.refetch}
          empty={{ icon: Receipt, title: 'No payments yet' }}
        />
      </Section>
      <ReceiptDialog payment={receipt} bill={receipt ? billById.get(receipt.billId) : null} onOpenChange={(o) => !o && setReceipt(null)} />
    </div>
  );
}

export function PaymentPage() {
  return (
    <>
      <PageHeader title="Pay" description="Pay your society bill online." />
      <React.Suspense fallback={<Section><LoadingRows rows={4} /></Section>}>
        <PaymentContent />
      </React.Suspense>
    </>
  );
}
