'use client';

/**
 * Printable GST maintenance invoice. Content follows the v1 bill (company, GSTIN/SAC, state code,
 * bill no./date/period, unit and resident, dues summary, line items, CGST/SGST, amount in words).
 *
 * Changed from v1 (see docs/MIGRATION.md): branding comes from the billing company instead of a
 * hard-coded "ashiana" logo; the account summary lists the unit's real recent bills instead of
 * fixed sample numbers; the amount in words is the backend's value.
 */
import * as React from 'react';
import { Download, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate, formatFixed, formatPeriod, toNumber } from '@/lib/format';
import { notify } from '@/lib/notify';
import { downloadElementAsPdf } from '@/lib/pdf';
import { BILL_STATUS, StatusBadge } from '@/components/shared/status';
import type { Bill, BillingProfile } from '@/types/api';
import { useBillingProfile, useUnitBills } from './api';
import { SocietyBill } from './society-bill';

const cell = 'border border-black/70 px-1.5 py-1';

/**
 * A maintenance bill in the society's chosen layout (Finance → Bill format and rules): the classic
 * GST invoice, or the society-standard format. `profile` is passed by the settings preview.
 */
export function BillDocument({ bill, id = 'bill-document', profile }: { bill: Bill; id?: string; profile?: BillingProfile }) {
  const loaded = useBillingProfile(!profile);
  const p = profile ?? loaded.data;
  if (p?.layout === 'SOCIETY_STANDARD') return <SocietyBill bill={bill} profile={p} id={id} />;
  return <ClassicBill bill={bill} id={id} />;
}

function ClassicBill({ bill, id }: { bill: Bill; id: string }) {
  const history = useUnitBills(bill.id === 'preview' ? undefined : bill.unitId);
  const company = bill.companyDetails;
  const complex = bill.complexDetails;
  const unit = bill.unitDetails;
  const cgstRate = toNumber(bill.cgstRate) ?? 0;
  const sgstRate = toNumber(bill.sgstRate) ?? 0;
  const taxable = toNumber(bill.taxableAmountTotal) ?? 0;
  const nonTaxable = toNumber(bill.nonTaxableAmountTotal) ?? 0;
  const lines = [...(bill.details ?? [])].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  const recent = [...(history.data ?? [])]
    .sort((a, b) => b.billYear - a.billYear || b.billMonth - a.billMonth)
    .slice(0, 4);

  return (
    <article
      id={id}
      className="print-surface mx-auto max-w-[820px] rounded-lg border bg-white p-6 font-sans text-[11px] leading-[15px] text-black tabular sm:p-8"
      aria-label={`Bill ${bill.billNumber}`}
    >
      <header className="flex items-start justify-between gap-6 border-b border-black pb-3">
        <div>
          <p className="text-[14px] font-semibold">{company?.name ?? 'Maintenance company'}</p>
          {company?.regnNo && <p>Regn. no. {company.regnNo}</p>}
          <p>{company?.address ?? ''}</p>
        </div>
        <div className="text-right">
          {company?.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- arbitrary per-company logo URL, printed as-is
            <img src={company.logoUrl} alt={company.name} className="ml-auto h-10 w-auto object-contain" />
          ) : (
            <p className="text-[13px] font-semibold">{complex?.name}</p>
          )}
          <p className="mt-1 text-[12px] font-medium">Maintenance bill</p>
        </div>
      </header>

      <section className="mt-3 grid grid-cols-[2fr_1fr] gap-2">
        <div className="border border-black/70 p-2">
          <dl className="grid grid-cols-[110px_1fr] gap-x-2 gap-y-1">
            <dt className="font-semibold">Complex</dt>
            <dd>
              <span className="font-semibold">{complex?.name}</span>
              <br />
              {complex?.address}
            </dd>
            <dt className="font-semibold">Unit</dt>
            <dd>
              {unit?.number}
              {bill.buildingDetails?.name ? `, ${bill.buildingDetails.name}` : ''} · Area {formatFixed(unit?.areaSqFt)} sq.ft.
            </dd>
            <dt className="font-semibold">Billed to</dt>
            <dd className="font-semibold">{unit?.residentName ?? '—'}</dd>
          </dl>
        </div>
        <div className="border border-black/70 p-2">
          <dl className="grid grid-cols-[70px_1fr] gap-x-2 gap-y-1">
            <dt className="font-semibold">State</dt>
            <dd>
              {complex?.state ?? '—'} {complex?.stateCode ? `(${complex.stateCode})` : ''}
            </dd>
            <dt className="font-semibold">GSTIN</dt>
            <dd className="font-mono">{company?.gstin ?? '—'}</dd>
            <dt className="font-semibold">SAC</dt>
            <dd className="font-mono">{company?.sac ?? '—'}</dd>
            <dt className="font-semibold">Bill no.</dt>
            <dd className="font-mono">{bill.billNumber}</dd>
            <dt className="font-semibold">Bill date</dt>
            <dd>{formatDate(bill.billDate)}</dd>
            <dt className="font-semibold">Period</dt>
            <dd>{formatPeriod(bill.billYear, bill.billMonth)}</dd>
            <dt className="font-semibold">Due date</dt>
            <dd className="font-semibold">{formatDate(bill.dueDate)}</dd>
          </dl>
        </div>
      </section>

      <table className="mt-2 w-full border-collapse text-center">
        <thead>
          <tr className="bg-black/[0.04]">
            {['Previous dues', 'Credits', 'Balance c/f', bill.interestLabel || 'Delayed payment charges', 'Current charges'].map((h) => (
              <th key={h} className={`${cell} font-semibold`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {[bill.previousDues, bill.credits, bill.balanceCarriedForward, bill.delayedPaymentCharges, bill.currentCharges].map((v, i) => (
              <td key={i} className={cell}>
                {formatFixed(v)}
              </td>
            ))}
          </tr>
          <tr>
            <td colSpan={4} className={`${cell} text-right font-semibold`}>
              Total amount due (₹)
            </td>
            <td className={`${cell} text-[13px] font-semibold`}>{formatFixed(bill.amountDue)}</td>
          </tr>
          <tr>
            <td colSpan={5} className={`${cell} text-left`}>
              <span className="font-semibold">Amount due in words:</span> {bill.amountDueInWords ?? `Rupees ${formatFixed(bill.amountDue)} only`}
            </td>
          </tr>
        </tbody>
      </table>

      <p className="mt-3 mb-1 text-center font-semibold">Details of this bill</p>
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-black/[0.04]">
            <th className={`${cell} text-left font-semibold`}>Description</th>
            <th className={`${cell} w-[70px] font-semibold`}>Rate</th>
            <th className={`${cell} w-[56px] font-semibold`}>Unit</th>
            <th className={`${cell} w-[64px] text-right font-semibold`}>Qty</th>
            <th className={`${cell} w-[86px] text-right font-semibold`}>Taxable</th>
            <th className={`${cell} w-[86px] text-right font-semibold`}>Non-taxable</th>
            <th className={`${cell} w-[86px] text-right font-semibold`}>Total</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.id ?? l.description}>
              <td className={cell}>
                {l.description}
                {l.sacCode && <span className="ml-1 font-mono text-[10px] text-black/60">SAC {l.sacCode}</span>}
              </td>
              <td className={`${cell} text-center`}>{(toNumber(l.rate) ?? 0) > 0 ? formatFixed(l.rate, 4) : '—'}</td>
              <td className={`${cell} text-center`}>{l.rateUnit ?? '—'}</td>
              <td className={`${cell} text-right`}>{toNumber(l.quantity) !== null ? formatFixed(l.quantity) : '—'}</td>
              <td className={`${cell} text-right`}>{formatFixed(l.taxableAmount)}</td>
              <td className={`${cell} text-right`}>{formatFixed(l.nonTaxableAmount)}</td>
              <td className={`${cell} text-right`}>{formatFixed(l.total)}</td>
            </tr>
          ))}
          <tr className="font-semibold">
            <td colSpan={4} className={cell} />
            <td className={`${cell} text-right`}>{formatFixed(taxable)}</td>
            <td className={`${cell} text-right`}>{formatFixed(nonTaxable)}</td>
            <td className={`${cell} text-right`}>{formatFixed(taxable + nonTaxable)}</td>
          </tr>
          {taxable > 0 && (
            <>
              <tr>
                <td colSpan={6} className={`${cell} text-right font-semibold`}>
                  CGST @ {formatFixed(cgstRate)}%
                </td>
                <td className={`${cell} text-right`}>{formatFixed(bill.cgstAmount)}</td>
              </tr>
              <tr>
                <td colSpan={6} className={`${cell} text-right font-semibold`}>
                  SGST @ {formatFixed(sgstRate)}%
                </td>
                <td className={`${cell} text-right`}>{formatFixed(bill.sgstAmount)}</td>
              </tr>
            </>
          )}
          <tr className="font-semibold">
            <td colSpan={6} className={`${cell} text-right`}>
              Current charges
            </td>
            <td className={`${cell} text-right`}>{formatFixed(bill.currentCharges)}</td>
          </tr>
        </tbody>
      </table>

      <section className="mt-3 grid grid-cols-2 gap-4">
        <div>
          <p className="mb-1 font-semibold">Recent bills for this unit</p>
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-black/[0.04]">
                <th className={`${cell} text-left font-semibold`}>Period</th>
                <th className={`${cell} text-right font-semibold`}>Amount due</th>
                <th className={`${cell} text-left font-semibold`}>Status</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={3} className={`${cell} text-black/60`}>
                    {history.isLoading ? 'Loading…' : 'No earlier bills'}
                  </td>
                </tr>
              ) : (
                recent.map((b) => (
                  <tr key={b.id}>
                    <td className={cell}>{formatPeriod(b.billYear, b.billMonth)}</td>
                    <td className={`${cell} text-right`}>{formatFixed(b.amountDue)}</td>
                    <td className={cell}>{BILL_STATUS[b.status]?.label ?? b.status.replace(/_/g, ' ').toLowerCase()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div>
          <p className="mb-1 font-semibold">How to pay</p>
          <ol className="list-decimal pl-4">
            <li>Pay online from the resident portal (UPI, cards, net banking) when enabled for your society.</li>
            <li>Or pay by local account-payee cheque in favour of “{company?.name ?? 'the maintenance company'}”.</li>
            <li>Cheques are accepted at the drop box or maintenance office in your complex.</li>
          </ol>
        </div>
      </section>

      <section className="mt-3">
        <p className="font-semibold">Please note</p>
        <ol className="list-decimal pl-4">
          <li>Clear your dues before the due date to avoid a delayed payment charge.</li>
          <li>
            GST on delayed payment charges is shown for information; the liability to pay GST at {formatFixed(cgstRate + sgstRate)}% on such
            charges arises when they are received.
          </li>
          <li>Whether tax is payable on reverse charge basis: No.</li>
        </ol>
      </section>

      <footer className="mt-6 flex items-end justify-between gap-6">
        <p className="text-[10px] text-black/70">
          Regd. office: {company?.address ?? '—'} · PAN <span className="font-mono">{company?.pan ?? '—'}</span>
        </p>
        <div className="w-48 text-center">
          <p className="mb-8 font-semibold">For {company?.name ?? 'the maintenance company'}</p>
          <p className="border-t border-black pt-1">Authorised signatory</p>
        </div>
      </footer>
    </article>
  );
}

/** Print and PDF export for any element id (bills, statements). */
export function useDocumentExport(elementId: string, fileName: string) {
  const [exporting, setExporting] = React.useState(false);

  const print = React.useCallback(() => window.print(), []);

  const exportPdf = React.useCallback(async () => {
    const el = document.getElementById(elementId);
    if (!el) {
      notify.error('Nothing to export', 'Open the document first.');
      return;
    }
    setExporting(true);
    try {
      await downloadElementAsPdf(el, fileName);
      notify.success('PDF downloaded', fileName);
    } catch (e) {
      console.error('[pdf] export failed', e);
      notify.error('Could not create the PDF', 'Try Print and choose “Save as PDF” instead.');
    } finally {
      setExporting(false);
    }
  }, [elementId, fileName]);

  return { print, exportPdf, exporting };
}

export function DocumentActions({ elementId, fileName }: { elementId: string; fileName: string }) {
  const { print, exportPdf, exporting } = useDocumentExport(elementId, fileName);
  return (
    <div className="no-print flex gap-2">
      <Button variant="secondary" onClick={print}>
        <Printer /> Print
      </Button>
      <Button variant="secondary" onClick={() => void exportPdf()} loading={exporting}>
        {!exporting && <Download />} Download PDF
      </Button>
    </div>
  );
}

export function BillStatusLine({ bill }: { bill: Bill }) {
  return (
    <div className="flex flex-wrap items-center gap-3 text-[13px] text-subtle">
      <StatusBadge map={BILL_STATUS} value={bill.status} />
      <span>Due {formatDate(bill.dueDate)}</span>
      <span className="font-mono text-xs">{bill.billNumber}</span>
    </div>
  );
}
