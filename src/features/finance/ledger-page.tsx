'use client';

/** Account ledger: opening balance, every posted entry with a running balance, and the closing balance. */
import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { BookUser } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/primitives';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EmptyState, ErrorState, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { csvFileName, downloadCsv, toCsv } from '@/lib/csv';
import { formatCurrency, formatDate } from '@/lib/format';
import { financeApi, fk, useAccounts, voucherTypeLabel } from './api';
import { DrCr, Gate, PeriodBar } from './components';
import { presetRange, type PresetKey } from './period';

function LedgerContent() {
  const params = useSearchParams();
  const accounts = useAccounts();
  const [chosen, setChosen] = React.useState<string | null>(params.get('account'));
  const accountId = chosen ?? accounts.data?.find((a) => a.systemKey === 'BANK')?.id ?? null;
  const [preset, setPreset] = React.useState<PresetKey>('thisFy');
  const [range, setRange] = React.useState(() => presetRange('thisFy'));
  const q = useQuery({
    queryKey: fk.report('ledger', { accountId, ...range }),
    queryFn: () => financeApi.ledger(accountId!, range.from, range.to),
    enabled: !!accountId,
  });
  const l = q.data;

  const exportCsv = () =>
    l &&
    downloadCsv(
      csvFileName('ledger', l.code, l.name, range.from, range.to),
      toCsv(
        [{ date: range.from, voucherNumber: '', voucherType: '', narration: 'Opening balance', counterAccounts: '', debit: 0, credit: 0, balance: l.opening }, ...l.lines],
        [
          { header: 'Date', value: (r) => r.date },
          { header: 'Voucher', value: (r) => r.voucherNumber },
          { header: 'Type', value: (r) => r.voucherType },
          { header: 'Particulars', value: (r) => r.narration },
          { header: 'Against', value: (r) => r.counterAccounts },
          { header: 'Debit', value: (r) => r.debit || '' },
          { header: 'Credit', value: (r) => r.credit || '' },
          { header: 'Balance (Dr+)', value: (r) => r.balance },
        ],
      ),
    );

  return (
    <>
      <PageHeader title="Ledger" description="Every entry in one account, with the running balance." />
      <PeriodBar
        range={range}
        onRange={setRange}
        preset={preset}
        onPreset={setPreset}
        actions={
          <>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ledger-account" className="sr-only">
                Account
              </Label>
              <Select value={accountId ?? ''} onValueChange={setChosen}>
                <SelectTrigger id="ledger-account" aria-label="Account" className="lg:w-72">
                  <SelectValue placeholder="Choose an account" />
                </SelectTrigger>
                <SelectContent>
                  {(accounts.data ?? []).map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.code} · {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="secondary" onClick={exportCsv} disabled={!l}>
              Export CSV
            </Button>
          </>
        }
      />
      {q.error ? (
        <Section>
          <ErrorState error={q.error} onRetry={q.refetch} />
        </Section>
      ) : !l ? (
        <Section>{accountId ? <LoadingRows /> : <EmptyState icon={BookUser} title="Choose an account" />}</Section>
      ) : (
        <Section flush title={`${l.code} · ${l.name}`} description={`${l.group} · ${l.period.label}`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm" aria-label={`Ledger of ${l.name}`}>
              <thead className="bg-raised/60 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-5 py-2 font-normal">Date</th>
                  <th className="px-2 py-2 font-normal">Voucher</th>
                  <th className="px-2 py-2 font-normal">Particulars</th>
                  <th className="px-2 py-2 text-right font-normal">Debit</th>
                  <th className="px-2 py-2 text-right font-normal">Credit</th>
                  <th className="px-5 py-2 text-right font-normal">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                <tr className="bg-raised/30">
                  <td className="px-5 py-2.5">{formatDate(range.from)}</td>
                  <td className="px-2 py-2.5" />
                  <td className="px-2 py-2.5 font-medium">Opening balance</td>
                  <td className="px-2 py-2.5" />
                  <td className="px-2 py-2.5" />
                  <td className="px-5 py-2.5 text-right">
                    <DrCr value={l.opening} />
                  </td>
                </tr>
                {l.lines.map((r, i) => (
                  <tr key={`${r.voucherId}-${i}`}>
                    <td className="px-5 py-2.5 whitespace-nowrap">{formatDate(r.date)}</td>
                    <td className="px-2 py-2.5">
                      <span className="font-mono text-xs">{r.voucherNumber}</span>
                      <span className="block text-xs text-muted-foreground">{voucherTypeLabel(r.voucherType)}</span>
                    </td>
                    <td className="max-w-sm px-2 py-2.5">
                      <span className="block truncate">{r.narration ?? '—'}</span>
                      {r.counterAccounts && <span className="block truncate text-xs text-muted-foreground">Against {r.counterAccounts}</span>}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular">{r.debit ? formatCurrency(r.debit) : ''}</td>
                    <td className="px-2 py-2.5 text-right tabular">{r.credit ? formatCurrency(r.credit) : ''}</td>
                    <td className="px-5 py-2.5 text-right">
                      <DrCr value={r.balance} />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t font-medium">
                <tr>
                  <td className="px-5 py-3" colSpan={3}>
                    Totals and closing balance
                  </td>
                  <td className="px-2 py-3 text-right tabular">{formatCurrency(l.totalDebit)}</td>
                  <td className="px-2 py-3 text-right tabular">{formatCurrency(l.totalCredit)}</td>
                  <td className="px-5 py-3 text-right">
                    <DrCr value={l.closing} />
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          {l.lines.length === 0 && <p className="border-t px-5 py-3 text-[13px] text-muted-foreground">No entries in this period.</p>}
        </Section>
      )}
    </>
  );
}

export function LedgerPage() {
  return (
    <Gate permission="REPORTS_VIEW" module="accounting">
      <React.Suspense>
        <LedgerContent />
      </React.Suspense>
    </Gate>
  );
}
