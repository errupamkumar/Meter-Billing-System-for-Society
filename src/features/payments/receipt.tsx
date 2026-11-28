'use client';

/**
 * Payment receipt: a printable acknowledgement for any recorded payment (online or at the office).
 * Built from the payment and its bill; every figure comes from the server. Receipts are standard in
 * Indian society software and residents need them for records and reimbursement.
 */
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatCurrency, formatDateTime, formatPeriod } from '@/lib/format';
import type { Bill, Payment } from '@/types/api';
import { DocumentActions } from '@/features/billing/bill-document';

export const receiptNumber = (p: Pick<Payment, 'id'>) => `RCPT-${p.id.replace(/-/g, '').slice(0, 10).toUpperCase()}`;

export function ReceiptDocument({ payment, bill, id = 'receipt-document' }: { payment: Payment; bill?: Bill | null; id?: string }) {
  const company = bill?.companyDetails;
  const complex = bill?.complexDetails;
  const rows: [string, React.ReactNode][] = [
    ['Receipt no.', <span key="n" className="font-mono">{receiptNumber(payment)}</span>],
    ['Date received', formatDateTime(payment.paymentDate)],
    ['Received from', payment.userName ?? '—'],
    ['Unit', bill?.unitDetails?.number ? `${bill.unitDetails.number}${bill.buildingDetails?.name ? `, ${bill.buildingDetails.name}` : ''}` : '—'],
    ['Against bill', bill ? <span key="b"><span className="font-mono">{bill.billNumber}</span> · {formatPeriod(bill.billYear, bill.billMonth)}</span> : <span key="b" className="font-mono">{payment.billId}</span>],
    ['Paid by', payment.paymentMode ?? '—'],
    ['Reference', payment.transactionId ? <span key="r" className="font-mono">{payment.transactionId}</span> : '—'],
    ['Received by', payment.receivedByUserName ?? (payment.paymentMode === 'Online Gateway' ? 'Online payment' : '—')],
  ];
  return (
    <article
      id={id}
      aria-label={`Receipt ${receiptNumber(payment)}`}
      className="print-surface mx-auto max-w-[640px] rounded-lg border bg-white p-6 font-sans text-[12px] leading-[17px] text-black tabular sm:p-8"
    >
      <header className="flex items-start justify-between gap-6 border-b border-black pb-3">
        <div>
          <p className="text-[14px] font-semibold">{company?.name ?? 'Society office'}</p>
          {company?.address && <p>{company.address}</p>}
          {company?.gstin && <p>GSTIN {company.gstin}</p>}
        </div>
        <div className="text-right">
          <p className="text-[13px] font-semibold">{complex?.name}</p>
          <p className="mt-1 text-[12px] font-medium">Payment receipt</p>
        </div>
      </header>
      <div className="mt-4 flex items-baseline justify-between border border-black/70 px-3 py-2">
        <span className="font-semibold">Amount received</span>
        <span className="text-[18px] font-semibold">{formatCurrency(payment.amountPaid)}</span>
      </div>
      <dl className="mt-4 grid grid-cols-[130px_1fr] gap-x-3 gap-y-1.5">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-semibold">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {payment.notes && <p className="mt-3 border-t border-black/30 pt-2">Note: {payment.notes}</p>}
      <footer className="mt-8 flex items-end justify-between gap-6 text-[11px]">
        <p className="max-w-[300px] text-black/70">Computer-generated receipt. Cheque payments are subject to realisation.</p>
        <div className="text-center">
          <div className="mb-1 h-8 w-44 border-b border-black" />
          <p>For {company?.name ?? 'the society'}</p>
        </div>
      </footer>
    </article>
  );
}

export function ReceiptDialog({
  payment,
  bill,
  onOpenChange,
}: {
  payment: Payment | null;
  bill?: Bill | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={!!payment} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        {payment && (
          <>
            <DialogHeader>
              <DialogTitle>Receipt for {formatCurrency(payment.amountPaid)}</DialogTitle>
            </DialogHeader>
            <DialogBody className="bg-raised/40 py-5">
              <ReceiptDocument payment={payment} bill={bill} />
            </DialogBody>
            <DialogFooter className="sm:justify-start">
              <DocumentActions elementId="receipt-document" fileName={`${receiptNumber(payment)}.pdf`} />
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
