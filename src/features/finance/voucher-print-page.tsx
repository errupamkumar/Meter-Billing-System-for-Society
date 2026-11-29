'use client';

/**
 * Printable voucher (receipt, payment, journal…) in the format societies file with their accounts:
 * society name, voucher type, number and date, particulars with debit and credit, amount in words,
 * narration, and signature boxes for Prepared by, Passed by and the receiver.
 */
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { ErrorState, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { formatDate, formatFixed } from '@/lib/format';
import { DocumentActions } from '@/features/billing/bill-document';
import { rupeesInWords } from '@/features/billing/bill-format';
import { financeApi, useFinanceMe, voucherTypeLabel } from './api';
import { Gate } from './components';

const cell = 'border border-black/70 px-2 py-1';

export function VoucherPrintPage() {
  const { id } = useParams<{ id: string }>();
  const voucher = useQuery({ queryKey: ['finance', 'voucher', id], queryFn: () => financeApi.voucher(id), enabled: !!id });
  const me = useFinanceMe();
  const v = voucher.data;
  const org = me.data?.organisation;

  return (
    <Gate permission="REPORTS_VIEW">
      <PageHeader
        title={v ? `${voucherTypeLabel(v.type)} voucher ${v.number}` : 'Voucher'}
        description="Print or save as PDF for the society's voucher file."
        actions={
          <div className="flex gap-2">
            <Link href="/finance/vouchers" className="no-print inline-flex items-center gap-1 text-[13px] text-primary hover:underline">
              <ArrowLeft className="size-4" strokeWidth={1.5} /> Day book
            </Link>
            {v && <DocumentActions elementId="voucher-document" fileName={`voucher-${v.number.replaceAll('/', '-')}.pdf`} />}
          </div>
        }
      />
      {voucher.isLoading ? (
        <Section>
          <LoadingRows rows={5} />
        </Section>
      ) : voucher.error || !v ? (
        <Section>
          <ErrorState error={voucher.error} onRetry={voucher.refetch} />
        </Section>
      ) : (
        <article
          id="voucher-document"
          className="print-surface mx-auto max-w-[760px] rounded-lg border bg-white p-6 text-[12px] leading-[17px] text-black tabular sm:p-8"
          aria-label={`Voucher ${v.number}`}
        >
          <header className="border-b border-black pb-3 text-center">
            <p className="text-[16px] font-semibold">{org?.societyName ?? 'Housing society'}</p>
            {org?.address && <p>{org.address}</p>}
            <p className="mt-2 text-[13px] font-semibold tracking-wide uppercase">{voucherTypeLabel(v.type)} voucher</p>
            {v.status === 'CANCELLED' && <p className="mt-1 font-semibold text-red-700">CANCELLED: {v.cancelReason}</p>}
          </header>
          <section className="mt-3 flex justify-between gap-4">
            <p>
              <span className="font-semibold">Voucher No:</span> <span className="font-mono">{v.number}</span>
            </p>
            <p>
              <span className="font-semibold">Date:</span> {formatDate(v.date)}
            </p>
          </section>
          {v.reference && (
            <p className="mt-1">
              <span className="font-semibold">Reference:</span> {v.reference}
            </p>
          )}
          <table className="mt-3 w-full border-collapse">
            <thead>
              <tr className="bg-black/[0.04]">
                <th className={`${cell} text-left font-semibold`}>Particulars</th>
                <th className={`${cell} w-32 text-right font-semibold`}>Debit (₹)</th>
                <th className={`${cell} w-32 text-right font-semibold`}>Credit (₹)</th>
              </tr>
            </thead>
            <tbody>
              {v.lines.map((l) => (
                <tr key={l.id}>
                  <td className={cell}>
                    {l.accountName}
                    {l.description && <span className="block text-[11px] text-black/70">{l.description}</span>}
                  </td>
                  <td className={`${cell} text-right`}>{l.debit ? formatFixed(l.debit) : ''}</td>
                  <td className={`${cell} text-right`}>{l.credit ? formatFixed(l.credit) : ''}</td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td className={`${cell} text-right`}>Total</td>
                <td className={`${cell} text-right`}>{formatFixed(v.amount)}</td>
                <td className={`${cell} text-right`}>{formatFixed(v.amount)}</td>
              </tr>
              <tr>
                <td colSpan={3} className={cell}>
                  <span className="font-semibold">In words:</span> {rupeesInWords(Number(v.amount))}
                </td>
              </tr>
            </tbody>
          </table>
          {v.narration && (
            <p className="mt-3">
              <span className="font-semibold">Narration:</span> {v.narration}
            </p>
          )}
          <footer className="mt-14 grid grid-cols-3 gap-6 text-center">
            {['Prepared by', 'Passed by', v.type === 'PAYMENT' ? "Receiver's signature" : 'Authorised signatory'].map((s) => (
              <p key={s} className="border-t border-black pt-1">
                {s}
              </p>
            ))}
          </footer>
          <p className="mt-4 text-center text-[10px] text-black/60">Prepared by {v.createdBy ?? 'System'} on {formatDate(v.createdAt)}</p>
        </article>
      )}
    </Gate>
  );
}
