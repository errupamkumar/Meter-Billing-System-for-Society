'use client';

/**
 * Financial statements generated from the books: profit and loss, balance sheet, cash flow and
 * trial balance, each for any date or period, with a comparison column.
 */
import * as React from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { CircleCheck, TriangleExclamationPoint } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ErrorState, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { csvFileName, downloadCsv, toCsv } from '@/lib/csv';
import { formatCurrency, formatDate } from '@/lib/format';
import { financeApi, fk, useFinanceSettings, type ReportSection } from './api';
import { Amount, Delta, Gate, PeriodBar } from './components';
import { presetRange, todayIso, type PresetKey } from './period';

const TABS = [
  { key: 'profit-and-loss', label: 'Profit and loss' },
  { key: 'balance-sheet', label: 'Balance sheet' },
  { key: 'cash-flow', label: 'Cash flow' },
  { key: 'trial-balance', label: 'Trial balance' },
] as const;
type Tab = (typeof TABS)[number]['key'];

function SectionTable({ section, compare, previousLabel, currentLabel, higherIsBetter = true, deltas = true }: { section: ReportSection; compare: boolean; previousLabel?: string; currentLabel: string; higherIsBetter?: boolean; deltas?: boolean }) {
  const showDelta = compare && deltas;
  const span = compare ? (showDelta ? 4 : 3) : 2;
  return (
    <table className="w-full text-sm" aria-label={section.label}>
      <thead className="sr-only">
        <tr>
          <th>Account</th>
          {compare && <th>{previousLabel}</th>}
          <th>{currentLabel}</th>
        </tr>
      </thead>
      <tbody>
        <tr className="bg-raised/50">
          <th colSpan={span} scope="colgroup" className="px-5 py-2 text-left text-xs font-medium text-subtle">
            {section.label}
          </th>
        </tr>
        {section.rows.map((r) => (
          <tr key={r.accountId ?? r.name} className="border-t">
            <td className="px-5 py-2">
              <span className="mr-2 font-mono text-xs text-muted-foreground">{r.code}</span>
              {r.name}
            </td>
            {compare && (
              <td className="w-36 px-3 py-2 text-right">
                <Amount value={r.previous} muted />
              </td>
            )}
            <td className="w-36 px-3 py-2 text-right">
              <Amount value={r.amount} />
            </td>
            {showDelta && <td className="w-24 px-3 py-2 text-right">{r.previous !== null && <Delta current={r.amount} previous={r.previous} higherIsBetter={higherIsBetter} />}</td>}
          </tr>
        ))}
        {section.rows.length === 0 && (
          <tr className="border-t">
            <td colSpan={span} className="px-5 py-2 text-[13px] text-muted-foreground">
              Nothing in this period
            </td>
          </tr>
        )}
        <tr className="border-t font-medium">
          <td className="px-5 py-2">Total {section.label.toLowerCase()}</td>
          {compare && (
            <td className="px-3 py-2 text-right">
              <Amount value={section.previousTotal} muted />
            </td>
          )}
          <td className="px-3 py-2 text-right">
            <Amount value={section.total} />
          </td>
          {showDelta && <td />}
        </tr>
      </tbody>
    </table>
  );
}

function HeadRow({ compare, previous, current, deltas = true }: { compare: boolean; previous?: string | null; current: string; deltas?: boolean }) {
  return (
    <div className="flex justify-end gap-0 border-b px-5 py-2 text-xs text-muted-foreground">
      {compare && <span className="w-36 px-3 text-right">{previous}</span>}
      <span className="w-36 px-3 text-right font-medium text-foreground">{current}</span>
      {compare && deltas && <span className="w-24" />}
    </div>
  );
}

function Strong({ label, value, previous, compare, deltas = true }: { label: string; value: number; previous?: number | null; compare: boolean; deltas?: boolean }) {
  return (
    <div className="flex items-baseline justify-end border-t px-5 py-3 font-medium">
      <span className="mr-auto">{label}</span>
      {compare && <Amount value={previous ?? null} muted signed className="w-36 px-3 text-right" />}
      <Amount value={value} signed className="w-36 px-3 text-right text-base" />
      {compare && deltas && <span className="w-24 px-3 text-right">{previous !== null && previous !== undefined && <Delta current={value} previous={previous} />}</span>}
    </div>
  );
}

function ProfitAndLoss({ from, to, compare }: { from: string; to: string; compare: boolean }) {
  const q = useQuery({ queryKey: fk.report('pl', { from, to, compare }), queryFn: () => financeApi.profitAndLoss(from, to, compare) });
  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (!q.data) return <LoadingRows rows={10} />;
  const d = q.data;
  const [di, de, ii, ie] = d.sections;
  const prev = d.previousPeriod?.label;
  const exportCsv = () =>
    downloadCsv(
      csvFileName('profit-and-loss', from, to),
      toCsv(
        d.sections.flatMap((s) => [...s.rows.map((r) => ({ section: s.label, ...r })), { section: s.label, accountId: null, code: '', name: `Total ${s.label}`, amount: s.total, previous: s.previousTotal }]),
        [
          { header: 'Section', value: (r) => r.section },
          { header: 'Code', value: (r) => r.code },
          { header: 'Account', value: (r) => r.name },
          { header: d.period.label, value: (r) => r.amount },
          ...(compare ? [{ header: prev ?? 'Previous', value: (r: { previous: number | null }) => r.previous }] : []),
        ],
      ),
    );
  return (
    <>
      <div className="no-print mb-3 flex justify-end">
        <Button variant="secondary" size="sm" onClick={exportCsv}>
          Export CSV
        </Button>
      </div>
      <Section flush title="Profit and loss" description={`${d.period.label}${compare && prev ? ` compared with ${prev}` : ''}`}>
        <HeadRow compare={compare} previous={prev} current={d.period.label} />
        <SectionTable section={di} compare={compare} previousLabel={prev} currentLabel={d.period.label} />
        <SectionTable section={de} compare={compare} previousLabel={prev} currentLabel={d.period.label} higherIsBetter={false} />
        <Strong label="Gross surplus" value={d.grossProfit} previous={d.previousGrossProfit} compare={compare} />
        <SectionTable section={ii} compare={compare} previousLabel={prev} currentLabel={d.period.label} />
        <SectionTable section={ie} compare={compare} previousLabel={prev} currentLabel={d.period.label} higherIsBetter={false} />
        <Strong label="Total income" value={d.totalIncome} previous={d.previousTotalIncome} compare={compare} />
        <Strong label="Total expenses" value={d.totalExpenses} previous={d.previousTotalExpenses} compare={compare} />
        <Strong label={d.netProfit < 0 ? 'Net deficit (loss)' : 'Net surplus (profit)'} value={d.netProfit} previous={d.previousNetProfit} compare={compare} />
      </Section>
    </>
  );
}

function BalanceSheet({ asOf, compare }: { asOf: string; compare: boolean }) {
  const q = useQuery({ queryKey: fk.report('bs', { asOf, compare }), queryFn: () => financeApi.balanceSheet(asOf, compare) });
  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (!q.data) return <LoadingRows rows={10} />;
  const d = q.data;
  const cur = `As of ${formatDate(d.asOf)}`;
  const prev = d.previousAsOf ? formatDate(d.previousAsOf) : undefined;
  return (
    <>
      <p role="status" className={cn('mb-4 flex items-center gap-2 text-[13px]', d.balanced ? 'text-success' : 'text-destructive')}>
        {d.balanced ? <CircleCheck className="size-4" strokeWidth={1.5} /> : <TriangleExclamationPoint className="size-4" strokeWidth={1.5} />}
        {d.balanced ? 'Balanced: assets equal liabilities, capital and surplus.' : 'Not balanced. Check opening balances in the chart of accounts.'}
      </p>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Section flush title="Liabilities and capital" description={cur}>
          <HeadRow compare={compare} previous={prev} current={formatDate(d.asOf)} deltas={false} />
          {[...d.equity, ...d.liabilities].map((s) => (
            <SectionTable key={s.key} section={s} compare={compare} previousLabel={prev} currentLabel={cur} deltas={false} />
          ))}
          <div className="flex items-baseline justify-end border-t px-5 py-2.5">
            <span className="mr-auto">Income less expenditure to date</span>
            {compare && <Amount value={d.previousSurplus} muted signed className="w-36 px-3 text-right" />}
            <Amount value={d.surplus} signed className="w-36 px-3 text-right" />
          </div>
          {d.openingDifference !== 0 && (
            <div className="flex items-baseline justify-end border-t px-5 py-2.5 text-destructive">
              <span className="mr-auto">Difference in opening balances</span>
              <Amount value={d.openingDifference} className="w-36 px-3 text-right" />
              {compare && <span className="w-36" />}
            </div>
          )}
          <Strong label="Total" value={d.totalLiabilitiesAndEquity} previous={d.previousTotalLiabilitiesAndEquity} compare={compare} deltas={false} />
        </Section>
        <Section flush title="Assets" description={cur}>
          <HeadRow compare={compare} previous={prev} current={formatDate(d.asOf)} deltas={false} />
          {d.assets.map((s) => (
            <SectionTable key={s.key} section={s} compare={compare} previousLabel={prev} currentLabel={cur} deltas={false} />
          ))}
          <Strong label="Total" value={d.totalAssets} previous={d.previousTotalAssets} compare={compare} deltas={false} />
        </Section>
      </div>
    </>
  );
}

function CashFlowReport({ from, to }: { from: string; to: string }) {
  const q = useQuery({ queryKey: fk.report('cf', { from, to }), queryFn: () => financeApi.cashFlow(from, to) });
  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (!q.data) return <LoadingRows rows={10} />;
  const d = q.data;
  return (
    <Section flush title="Cash flow" description={`${d.period.label} · direct method, cash in hand and bank accounts`}>
      <div className="flex items-baseline justify-between px-5 py-3">
        <span>Opening cash and bank</span>
        <Amount value={d.openingCash} className="font-medium" />
      </div>
      {d.sections.map((s) => (
        <table key={s.key} className="w-full text-sm" aria-label={s.label}>
          <thead>
            <tr className="bg-raised/50 text-xs text-subtle">
              <th className="px-5 py-2 text-left font-medium">{s.label}</th>
              <th className="w-32 px-3 py-2 text-right font-normal">In</th>
              <th className="w-32 px-3 py-2 text-right font-normal">Out</th>
              <th className="w-36 px-5 py-2 text-right font-normal">Net</th>
            </tr>
          </thead>
          <tbody>
            {s.items.map((i) => (
              <tr key={i.label} className="border-t">
                <td className="px-5 py-2">{i.label}</td>
                <td className="px-3 py-2 text-right tabular">{i.inflow ? formatCurrency(i.inflow) : ''}</td>
                <td className="px-3 py-2 text-right tabular">{i.outflow ? formatCurrency(i.outflow) : ''}</td>
                <td className="px-5 py-2 text-right">
                  <Amount value={i.net} signed />
                </td>
              </tr>
            ))}
            {s.items.length === 0 && (
              <tr className="border-t">
                <td colSpan={4} className="px-5 py-2 text-[13px] text-muted-foreground">
                  No cash movement
                </td>
              </tr>
            )}
            <tr className="border-t font-medium">
              <td className="px-5 py-2" colSpan={3}>
                Net cash from {s.label.toLowerCase()}
              </td>
              <td className="px-5 py-2 text-right">
                <Amount value={s.net} signed />
              </td>
            </tr>
          </tbody>
        </table>
      ))}
      <div className="flex items-baseline justify-between border-t px-5 py-3 font-medium">
        <span>Net change in cash</span>
        <Amount value={d.netChange} signed />
      </div>
      <div className="flex items-baseline justify-between border-t px-5 py-3 font-medium">
        <span>Closing cash and bank</span>
        <Amount value={d.closingCash} className="text-base" />
      </div>
      <div className="border-t px-5 py-3 text-[13px] text-subtle">
        {d.closingByAccount.map((a) => (
          <p key={a.accountId ?? a.name} className="flex justify-between">
            <span>{a.name}</span>
            <span className="tabular">{formatCurrency(a.amount)}</span>
          </p>
        ))}
      </div>
    </Section>
  );
}

function TrialBalanceReport({ asOf }: { asOf: string }) {
  const q = useQuery({ queryKey: fk.report('tb', { asOf }), queryFn: () => financeApi.trialBalance(asOf) });
  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (!q.data) return <LoadingRows rows={10} />;
  const d = q.data;
  return (
    <Section flush title="Trial balance" description={`As of ${formatDate(d.asOf)}`} actions={d.balanced ? <span className="text-[13px] text-success">Debits equal credits</span> : <span className="text-[13px] text-destructive">Out by {formatCurrency(Math.abs(d.totalDebit - d.totalCredit))}</span>}>
      <table className="w-full text-sm" aria-label="Trial balance">
        <thead className="bg-raised/60 text-left text-xs text-muted-foreground">
          <tr>
            <th className="px-5 py-2 font-normal">Account</th>
            <th className="px-3 py-2 font-normal">Group</th>
            <th className="w-36 px-3 py-2 text-right font-normal">Debit</th>
            <th className="w-36 px-5 py-2 text-right font-normal">Credit</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {d.rows.map((r) => (
            <tr key={r.accountId}>
              <td className="px-5 py-2">
                <span className="mr-2 font-mono text-xs text-muted-foreground">{r.code}</span>
                {r.name}
              </td>
              <td className="px-3 py-2 text-subtle">{r.group}</td>
              <td className="px-3 py-2 text-right tabular">{r.debit ? formatCurrency(r.debit) : ''}</td>
              <td className="px-5 py-2 text-right tabular">{r.credit ? formatCurrency(r.credit) : ''}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t font-medium">
          <tr>
            <td className="px-5 py-3" colSpan={2}>
              Total
            </td>
            <td className="px-3 py-3 text-right tabular">{formatCurrency(d.totalDebit)}</td>
            <td className="px-5 py-3 text-right tabular">{formatCurrency(d.totalCredit)}</td>
          </tr>
        </tfoot>
      </table>
    </Section>
  );
}

function StatementsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const settings = useFinanceSettings();
  const fy = settings.data?.fyStartMonth ?? 4;
  const tab = (TABS.find((t) => t.key === search.get('tab'))?.key ?? 'profit-and-loss') as Tab;
  const [preset, setPreset] = React.useState<PresetKey>('thisMonth');
  const [range, setRange] = React.useState(() => presetRange('thisMonth'));
  const [compare, setCompare] = React.useState(true);
  const asOf = tab === 'balance-sheet' || tab === 'trial-balance';
  const asOfDate = range.to > todayIso() && preset !== 'custom' ? todayIso() : range.to;

  return (
    <>
      <PageHeader title="Financial statements" description="Prepared automatically from every posted voucher. Cancelled vouchers never count." />
      <div role="tablist" aria-label="Statements" className="no-print mb-4 flex gap-1 overflow-x-auto border-b">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            onClick={() => router.replace(`${pathname}?tab=${t.key}`)}
            className={cn('-mb-px border-b-2 px-3 py-2 text-sm whitespace-nowrap transition-colors', tab === t.key ? 'border-primary font-medium text-foreground' : 'border-transparent text-subtle hover:text-foreground')}
          >
            {t.label}
          </button>
        ))}
      </div>
      <PeriodBar
        range={asOf ? { ...range, to: asOfDate } : range}
        onRange={setRange}
        preset={preset}
        onPreset={setPreset}
        compare={tab === 'cash-flow' || tab === 'trial-balance' ? undefined : compare}
        onCompare={tab === 'cash-flow' || tab === 'trial-balance' ? undefined : setCompare}
        asOf={asOf}
        fyStartMonth={fy}
      />
      <div role="tabpanel" aria-label={TABS.find((t) => t.key === tab)?.label}>
        {tab === 'profit-and-loss' && <ProfitAndLoss from={range.from} to={range.to} compare={compare} />}
        {tab === 'balance-sheet' && <BalanceSheet asOf={asOfDate} compare={compare} />}
        {tab === 'cash-flow' && <CashFlowReport from={range.from} to={range.to} />}
        {tab === 'trial-balance' && <TrialBalanceReport asOf={asOfDate} />}
      </div>
    </>
  );
}

export function StatementsPage() {
  return (
    <Gate permission="REPORTS_VIEW" module="reports">
      <React.Suspense>
        <StatementsContent />
      </React.Suspense>
    </Gate>
  );
}
