'use client';

/**
 * Printable tax invoice in the format configured in Finance settings (title, template, GST
 * breakdown, terms, bank details, footer, custom fields). Same print surface as maintenance bills.
 */
import { cn } from '@/lib/utils';
import { formatCurrency, formatDate, formatNumber } from '@/lib/format';
import { site } from '@/config/site';
import { useBranding } from '@/features/society/api';
import { useFinanceMe, type CustomField, type FinanceSettings, type Invoice } from './api';

export function InvoiceDocument({ invoice, settings, id = 'invoice-document' }: { invoice: Invoice; settings?: FinanceSettings; id?: string }) {
  const branding = useBranding();
  const org = useFinanceMe().data?.organisation;
  const society = branding.data?.displayName || org?.societyName || site.company;
  const compact = settings?.invoiceTemplate === 'COMPACT';
  const showTax = settings?.showTaxBreakdown !== false;
  const fields: CustomField[] = settings?.customFields ?? [];
  const custom = fields.filter((f) => invoice.customFields?.[f.key]);
  const draft = invoice.status === 'DRAFT';
  const cancelled = invoice.status === 'CANCELLED';

  return (
    <article
      id={id}
      aria-label={`Invoice ${invoice.number}`}
      className="print-surface relative mx-auto max-w-[820px] overflow-hidden rounded-lg border bg-white p-6 font-sans text-[12px] leading-[17px] text-black tabular sm:p-8"
    >
      {(draft || cancelled) && (
        <p className="pointer-events-none absolute top-6 right-6 rotate-[-8deg] rounded border-2 border-black/40 px-3 py-1 text-[14px] font-semibold tracking-wide text-black/50">
          {draft ? 'DRAFT' : 'CANCELLED'}
        </p>
      )}
      <header className="flex items-start justify-between gap-6 border-b border-black pb-3">
        <div>
          <p className="text-[15px] font-semibold">{society}</p>
          {org?.address && <p>{org.address}</p>}
          {org?.companyName && org.companyName !== society && <p className="text-black/70">Managed by {org.companyName}</p>}
          {org?.gstin && <p>GSTIN {org.gstin}</p>}
          {org?.state && (
            <p>
              State {org.state}
              {org.stateCode ? ` (${org.stateCode})` : ''}
            </p>
          )}
        </div>
        <div className="text-right">
          <p className="text-[15px] font-semibold">{settings?.invoiceTitle ?? 'Tax invoice'}</p>
          <p className="font-mono">{invoice.number}</p>
        </div>
      </header>

      <section className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-wide text-black/60 uppercase">Billed to</p>
          <p className="mt-1 font-semibold">{invoice.party.name}</p>
          {invoice.party.address && <p className="whitespace-pre-line">{invoice.party.address}</p>}
          {invoice.party.gstin && <p>GSTIN {invoice.party.gstin}</p>}
          {invoice.party.email && <p>{invoice.party.email}</p>}
        </div>
        <dl className="grid grid-cols-[110px_1fr] content-start gap-x-2 gap-y-1">
          <dt className="font-semibold">Invoice date</dt>
          <dd>{formatDate(invoice.date)}</dd>
          <dt className="font-semibold">Due date</dt>
          <dd>{formatDate(invoice.dueDate)}</dd>
          <dt className="font-semibold">Supply</dt>
          <dd>{invoice.interState ? 'Inter-state (IGST)' : 'Intra-state (CGST + SGST)'}</dd>
          {custom.map((f) => (
            <div key={f.key} className="contents">
              <dt className="font-semibold">{f.label}</dt>
              <dd>{invoice.customFields[f.key]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <table className={cn('mt-5 w-full border-collapse', !compact && 'border border-black/70')}>
        <thead>
          <tr className={cn('text-left', compact ? 'border-b border-black' : 'bg-black/[0.04]')}>
            <th className={cn('py-1.5 pr-2', !compact && 'border border-black/70 px-2')}>#</th>
            <th className={cn('py-1.5 pr-2', !compact && 'border border-black/70 px-2')}>Description</th>
            {!compact && <th className="border border-black/70 px-2 py-1.5">HSN/SAC</th>}
            <th className={cn('py-1.5 pr-2 text-right', !compact && 'border border-black/70 px-2')}>Qty</th>
            <th className={cn('py-1.5 pr-2 text-right', !compact && 'border border-black/70 px-2')}>Rate</th>
            {showTax && <th className={cn('py-1.5 pr-2 text-right', !compact && 'border border-black/70 px-2')}>GST</th>}
            <th className={cn('py-1.5 text-right', !compact && 'border border-black/70 px-2')}>Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.lines.map((l, i) => (
            <tr key={l.id ?? i} className={cn(compact && 'border-b border-black/15')}>
              <td className={cn('py-1.5 pr-2 align-top', !compact && 'border border-black/70 px-2')}>{i + 1}</td>
              <td className={cn('py-1.5 pr-2 align-top', !compact && 'border border-black/70 px-2')}>{l.description}</td>
              {!compact && <td className="border border-black/70 px-2 py-1.5 align-top font-mono">{l.hsnSac || '—'}</td>}
              <td className={cn('py-1.5 pr-2 text-right align-top', !compact && 'border border-black/70 px-2')}>{formatNumber(l.quantity, 3)}</td>
              <td className={cn('py-1.5 pr-2 text-right align-top', !compact && 'border border-black/70 px-2')}>{formatNumber(l.rate, 2)}</td>
              {showTax && <td className={cn('py-1.5 pr-2 text-right align-top', !compact && 'border border-black/70 px-2')}>{formatNumber(l.taxRate, 2)}%</td>}
              <td className={cn('py-1.5 text-right align-top', !compact && 'border border-black/70 px-2')}>{formatNumber(l.amount, 2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="mt-4 ml-auto w-full max-w-[320px]">
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
          <dt>Taxable value</dt>
          <dd className="text-right">{formatCurrency(invoice.subtotal)}</dd>
          {showTax && invoice.interState && (
            <>
              <dt>IGST</dt>
              <dd className="text-right">{formatCurrency(invoice.igst)}</dd>
            </>
          )}
          {showTax && !invoice.interState && (
            <>
              <dt>CGST</dt>
              <dd className="text-right">{formatCurrency(invoice.cgst)}</dd>
              <dt>SGST</dt>
              <dd className="text-right">{formatCurrency(invoice.sgst)}</dd>
            </>
          )}
          {!showTax && invoice.taxTotal > 0 && (
            <>
              <dt>GST</dt>
              <dd className="text-right">{formatCurrency(invoice.taxTotal)}</dd>
            </>
          )}
          <dt className="border-t border-black pt-1 font-semibold">Total</dt>
          <dd className="border-t border-black pt-1 text-right text-[14px] font-semibold">{formatCurrency(invoice.total)}</dd>
          {invoice.amountPaid > 0 && (
            <>
              <dt>Received</dt>
              <dd className="text-right">{formatCurrency(invoice.amountPaid)}</dd>
              <dt className="font-semibold">Balance due</dt>
              <dd className="text-right font-semibold">{formatCurrency(invoice.balance)}</dd>
            </>
          )}
        </dl>
      </section>

      {invoice.notes && <p className="mt-4 whitespace-pre-line">{invoice.notes}</p>}
      {settings?.showBankDetails && settings.bankDetails && (
        <section className="mt-4">
          <p className="font-semibold">Bank details</p>
          <p className="whitespace-pre-line">{settings.bankDetails}</p>
        </section>
      )}
      {settings?.invoiceTerms && (
        <section className="mt-4">
          <p className="font-semibold">Terms</p>
          <p className="whitespace-pre-line text-black/80">{settings.invoiceTerms}</p>
        </section>
      )}
      <footer className="mt-8 flex items-end justify-between gap-6 text-[11px]">
        <p className="max-w-[360px] text-black/60">{settings?.invoiceFooter}</p>
        <div className="text-center">
          <div className="mb-1 h-8 w-44 border-b border-black" />
          <p>For {society}</p>
        </div>
      </footer>
    </article>
  );
}
