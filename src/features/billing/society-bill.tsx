'use client';

/**
 * "Society standard" maintenance bill: the format most co-operative housing societies print
 * (society name, address and registration number; member name, bill no., bill date, month, flat or
 * shop no., due date and area; particulars with interest and outstanding; total in words; payment
 * notes; "For <society>" signatory; computer-generated footer). Every label and note comes from
 * Finance → Bill format and rules, so no society's wording is hard-coded.
 */
import type { ReactNode } from 'react';
import { formatDate, formatFixed, toNumber } from '@/lib/format';
import type { Bill, BillingProfile } from '@/types/api';
import { rupeesInWords, withSociety } from './bill-format';

const cell = 'border border-black/70 px-2 py-1';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function SocietyBill({ bill, profile, id }: { bill: Bill; profile: BillingProfile; id: string }) {
  const society = bill.complexDetails?.name ?? 'Housing society';
  const commercial = bill.buildingDetails?.type === 'Commercial';
  const unitLabel = commercial ? profile.commercialUnitLabel : profile.unitLabel;
  const lines = [...(bill.details ?? [])]
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    .filter((l) => profile.showZeroLines || (toNumber(l.total) ?? 0) !== 0);
  const gst = toNumber(bill.totalGstAmount) ?? 0;
  const interest = toNumber(bill.delayedPaymentCharges) ?? 0;
  const outstanding = toNumber(bill.balanceCarriedForward) ?? 0;
  const roundOff = toNumber(bill.roundOff) ?? 0;
  const rows: { label: string; amount: number }[] = [
    ...lines.map((l) => ({ label: l.description, amount: toNumber(l.total) ?? 0 })),
    ...(gst ? [{ label: 'GST', amount: gst }] : []),
    ...(interest || profile.showZeroLines ? [{ label: bill.interestLabel || 'Interest', amount: interest }] : []),
    { label: outstanding < 0 ? 'Advance' : 'Outstanding', amount: outstanding },
    ...(roundOff ? [{ label: 'Round off', amount: roundOff }] : []),
  ];
  const notes = (profile.notes ?? '').split('\n').map((n) => n.trim()).filter(Boolean);

  return (
    <article
      id={id}
      className="print-surface mx-auto max-w-[760px] rounded-lg border bg-white p-6 font-sans text-[12px] leading-[17px] text-black tabular sm:p-8"
      aria-label={`Bill ${bill.billNumber}`}
    >
      <header className="border-b border-black pb-3 text-center">
        <p className="text-[12px] font-semibold tracking-wide uppercase">{profile.billTitle}</p>
        <p className="mt-1 text-[16px] font-semibold">{society}</p>
        {bill.complexDetails?.address && <p>{bill.complexDetails.address}</p>}
        {profile.registrationNumber && <p className="text-[11px]">{profile.registrationNumber}</p>}
      </header>

      <section className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1">
        <Field label="Name" value={bill.unitDetails?.residentName ?? '—'} wide />
        <Field label="Bill No" value={<span className="font-mono">{bill.billNumber}</span>} />
        <Field label="Bill Date" value={formatDate(bill.billDate)} />
        <Field label="Month" value={`${MONTHS[bill.billMonth - 1]}-${bill.billYear}`} />
        <Field label={unitLabel} value={bill.unitDetails?.number ?? '—'} />
        <Field label="Due Date" value={<span className="font-semibold">{formatDate(bill.dueDate)}</span>} />
        <Field label="Area" value={`${formatFixed(bill.unitDetails?.areaSqFt, 0)} sq ft`} />
      </section>

      <table className="mt-3 w-full border-collapse">
        <thead>
          <tr className="bg-black/[0.04]">
            <th className={`${cell} w-12 text-left font-semibold`}>Sr.</th>
            <th className={`${cell} text-left font-semibold`}>Particulars</th>
            <th className={`${cell} w-32 text-right font-semibold`}>Amount (₹)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={`${r.label}-${i}`}>
              <td className={cell}>{i + 1}</td>
              <td className={cell}>{r.label}</td>
              <td className={`${cell} text-right`}>{formatFixed(r.amount)}</td>
            </tr>
          ))}
          <tr className="font-semibold">
            <td className={cell} />
            <td className={`${cell} text-right`}>Total</td>
            <td className={`${cell} text-right text-[13px]`}>{formatFixed(bill.amountDue)}</td>
          </tr>
          <tr>
            <td colSpan={3} className={cell}>
              <span className="font-semibold">In words:</span> {bill.amountDueInWords || rupeesInWords(toNumber(bill.amountDue))}
            </td>
          </tr>
        </tbody>
      </table>

      {(notes.length > 0 || profile.payeeName || profile.bankDetails) && (
        <section className="mt-3">
          <p className="font-semibold">Note</p>
          <ol className="list-decimal pl-5">
            {profile.payeeName && <li>Cheque to be drawn in favour of “{profile.payeeName}”. Mention your name and {unitLabel.toLowerCase()} on the back.</li>}
            {profile.bankDetails && <li>NEFT / online transfer: {profile.bankDetails}</li>}
            {notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ol>
        </section>
      )}

      <footer className="mt-8">
        <div className="ml-auto w-64 text-center">
          <p className="mb-10 font-semibold">{withSociety(profile.signatoryFor, society) || `For ${society}`}</p>
          <p className="border-t border-black pt-1">{profile.signatoryTitle || 'Authorised signatory'}</p>
        </div>
        {profile.footerNote && <p className="mt-4 text-center text-[10px] text-black/70">{profile.footerNote}</p>}
      </footer>
    </article>
  );
}

function Field({ label, value, wide }: { label: string; value: ReactNode; wide?: boolean }) {
  return (
    <div className={`flex gap-2 ${wide ? 'col-span-2' : ''}`}>
      <span className="w-24 shrink-0 font-semibold">{label}</span>
      <span>: {value}</span>
    </div>
  );
}
