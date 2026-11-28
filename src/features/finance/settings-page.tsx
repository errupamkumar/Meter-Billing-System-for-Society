'use client';

/**
 * Finance settings (admins): billing workflow and defaults, invoice format with a live preview,
 * custom invoice fields, dashboard KPI cards and widgets, finance modules, and the role and
 * permission matrix.
 */
import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/primitives';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox, Switch } from '@/components/ui/toggles';
import { ErrorState, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { MONTHS } from '@/lib/format';
import { financeApi, fk, ROLE_LABELS, useFinanceMutation, useFinanceSettings, type FinanceSettings, type Invoice, type Permission } from './api';
import { Gate } from './components';
import { InvoiceDocument } from './invoice-document';

const TABS = [
  { key: 'general', label: 'Workflow and defaults' },
  { key: 'format', label: 'Invoice format' },
  { key: 'fields', label: 'Custom fields' },
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'modules', label: 'Modules' },
  { key: 'permissions', label: 'Roles and permissions' },
] as const;

export const KPI_LABELS: Record<string, string> = {
  REVENUE: 'Total revenue',
  EXPENSES: 'Total expenses',
  NET_PROFIT: 'Net profit or loss',
  RECEIVABLES: 'Outstanding receivables',
  INVOICES: 'Invoices and bills raised',
  PAYABLES: 'Outstanding payables',
  CASH_BANK: 'Cash and bank balance',
  COLLECTIONS: 'Money received',
};
export const WIDGET_LABELS: Record<string, string> = {
  TREND: 'Revenue and expenses chart',
  EXPENSE_BREAKDOWN: 'Where the money went',
  RECEIVABLES_AGING: 'Receivables by age',
  RECENT_VOUCHERS: 'Latest vouchers',
};

function Row({ id, label, hint, children }: { id?: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 border-t py-4 first:border-t-0 first:pt-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-center">
      <div>
        <Label htmlFor={id}>{label}</Label>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div>{children}</div>
    </div>
  );
}

function SwitchRow({ id, label, hint, checked, onChange }: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <Row id={id} label={label} hint={hint}>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </Row>
  );
}

const SAMPLE = (s: FinanceSettings): Invoice => ({
  id: 'preview',
  number: s.nextInvoiceNumber ?? 'INV/26-27/0001',
  party: { id: 'p', name: 'Sharma Caterers', type: 'CUSTOMER', gstin: '20AAACS1234F1Z5', email: 'accounts@sharmacaterers.in', phone: null, address: 'Main Road, Jamshedpur', userId: null, active: true, receivable: 0, payable: 0 },
  date: new Date().toISOString().slice(0, 10),
  dueDate: new Date(Date.now() + s.defaultDueDays * 86400000).toISOString().slice(0, 10),
  status: 'ISSUED',
  interState: false,
  subtotal: 6000,
  taxTotal: 1080,
  cgst: 540,
  sgst: 540,
  igst: 0,
  roundOff: 0,
  total: 7080,
  amountPaid: 0,
  balance: 7080,
  notes: 'Event on Saturday, 6 pm to 10 pm.',
  customFields: Object.fromEntries(s.customFields.map((f) => [f.key, f.label === 'Event name' ? 'Annual day' : 'Sample value'])),
  voucherId: null,
  createdBy: null,
  issuedBy: null,
  createdAt: '',
  overdue: false,
  lines: [
    { description: 'Community hall hire', hsnSac: '997212', accountId: 'a', quantity: 1, rate: 5000, taxRate: 18, amount: 5000, taxAmount: 900 },
    { description: 'Sound system', hsnSac: '997329', accountId: 'a', quantity: 1, rate: 1000, taxRate: 18, amount: 1000, taxAmount: 180 },
  ],
  receipts: [],
});

function PermissionsTab() {
  const q = useQuery({ queryKey: fk.permissions, queryFn: financeApi.permissions });
  const set = useFinanceMutation({ mutationFn: financeApi.setPermission, success: (_d, v) => `${ROLE_LABELS[v.role] ?? v.role}: ${v.granted ? 'allowed' : 'removed'}`, error: 'Could not change the permission' });
  const reset = useFinanceMutation({ mutationFn: financeApi.resetPermissions, success: 'Permissions reset to the defaults', error: 'Could not reset' });
  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (!q.data) return <LoadingRows />;
  const m = q.data;
  return (
    <Section
      flush
      title="Roles and permissions"
      description="Admins always have every permission. Residents never see finance."
      actions={
        <>
          <Button variant="ghost" size="sm" onClick={() => reset.mutate()} loading={reset.isPending}>
            {!reset.isPending && <RotateCcw />} Reset to defaults
          </Button>
          <Button variant="secondary" size="sm" asChild>
            <Link href="/admin/users">Manage user accounts</Link>
          </Button>
        </>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm" aria-label="Permissions by role">
          <thead className="bg-raised/60 text-xs text-muted-foreground">
            <tr>
              <th className="px-5 py-2 text-left font-normal">Permission</th>
              {m.roles.map((r) => (
                <th key={r} className="w-32 px-3 py-2 text-center font-normal">
                  {ROLE_LABELS[r] ?? r}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {m.permissions.map((p) => (
              <tr key={p.key}>
                <td className="px-5 py-2.5">{p.label}</td>
                {m.roles.map((r) => (
                  <td key={r} className="px-3 py-2.5 text-center">
                    <Checkbox
                      aria-label={`${ROLE_LABELS[r] ?? r}: ${p.label}`}
                      checked={!!m.grants[r]?.[p.key as Permission]}
                      disabled={set.isPending}
                      onCheckedChange={(v) => set.mutate({ role: r, permission: p.key as Permission, granted: v === true })}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t px-5 py-3 text-xs text-muted-foreground">
        Changes apply at the user&rsquo;s next page load. Give people a finance role (Accountant, Billing user or Viewer) under Administration → User accounts.
      </p>
    </Section>
  );
}

function SettingsForm({ initial }: { initial: FinanceSettings }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const tab = TABS.find((t) => t.key === search.get('tab'))?.key ?? 'general';
  const [s, setS] = React.useState<FinanceSettings>(initial);
  const [error, setError] = React.useState<string | null>(null);
  const dirty = JSON.stringify(s) !== JSON.stringify(initial);
  const save = useFinanceMutation({ mutationFn: financeApi.saveSettings, success: 'Finance settings saved', error: 'Could not save settings', onSuccess: (saved) => setS(saved) });
  const up = <K extends keyof FinanceSettings>(k: K, v: FinanceSettings[K]) => setS((prev) => ({ ...prev, [k]: v }));

  const submit = () => {
    if (!s.invoiceNumberFormat.includes('{SEQ}')) return setError('The invoice number format must include {SEQ}.');
    const keys = s.customFields.map((f) => f.key);
    if (s.customFields.some((f) => !f.key.trim() || !f.label.trim())) return setError('Every custom field needs a key and a label.');
    if (new Set(keys).size !== keys.length) return setError('Custom field keys must be unique.');
    setError(null);
    save.mutate(s);
  };

  const move = (list: 'kpis' | 'widgets', i: number, dir: -1 | 1) => {
    const arr = [...s.dashboard[list]];
    const j = i + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    up('dashboard', { ...s.dashboard, [list]: arr });
  };
  const toggleCard = (list: 'kpis' | 'widgets', key: string, visible: boolean) =>
    up('dashboard', { ...s.dashboard, [list]: s.dashboard[list].map((c) => (c.key === key ? { ...c, visible } : c)) });

  const preview = `${s.invoiceNumberFormat}`
    .replace('{PREFIX}', s.invoicePrefix || 'INV')
    .replace('{FY}', '26-27')
    .replace('{YYYY}', String(new Date().getFullYear()))
    .replace('{MM}', String(new Date().getMonth() + 1).padStart(2, '0'))
    .replace('{SEQ}', '1'.padStart(s.numberPadding, '0'));

  return (
    <>
      <div role="tablist" aria-label="Settings" className="mb-4 flex gap-1 overflow-x-auto border-b">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            onClick={() => router.replace(`${pathname}?tab=${t.key}`)}
            className={cn('-mb-px border-b-2 px-3 py-2 text-sm whitespace-nowrap transition-colors', tab === t.key ? 'border-primary font-medium' : 'border-transparent text-subtle hover:text-foreground')}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" aria-label={TABS.find((t) => t.key === tab)?.label}>
        {tab === 'general' && (
          <Section title="Workflow and defaults">
            <SwitchRow id="s-approval" label="Invoices need approval" hint="Billing users save drafts; someone with “Issue and cancel invoices” approves and issues them." checked={s.invoiceApprovalRequired} onChange={(v) => up('invoiceApprovalRequired', v)} />
            <Row id="s-limit" label="Expense approval limit (₹)" hint="Expenses above this need “Record expenses above the approval limit”. 0 means no limit.">
              <Input id="s-limit" type="number" min="0" step="1" value={s.expenseApprovalLimit} onChange={(e) => up('expenseApprovalLimit', Number(e.target.value) || 0)} className="max-w-48" />
            </Row>
            <Row id="s-due" label="Default payment terms (days)" hint="Due date = invoice date + this many days.">
              <Input id="s-due" type="number" min="0" max="365" value={s.defaultDueDays} onChange={(e) => up('defaultDueDays', Number(e.target.value) || 0)} className="max-w-32" />
            </Row>
            <Row id="s-tax" label="Default GST rate (%)">
              <Input id="s-tax" type="number" min="0" max="100" step="0.01" value={s.defaultTaxRate} onChange={(e) => up('defaultTaxRate', Number(e.target.value) || 0)} className="max-w-32" />
            </Row>
            <Row id="s-fy" label="Financial year starts in">
              <Select value={String(s.fyStartMonth)} onValueChange={(v) => up('fyStartMonth', Number(v))}>
                <SelectTrigger id="s-fy" className="max-w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MONTHS.map((m, i) => (
                    <SelectItem key={m} value={String(i + 1)}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Row>
            <SwitchRow id="s-sync" label="Post society billing to the books" hint="Maintenance bills and payments are posted automatically (at most once a minute) when finance pages are opened." checked={s.syncMaintenance} onChange={(v) => up('syncMaintenance', v)} />
          </Section>
        )}

        {tab === 'format' && (
          <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <Section title="Invoice format">
              <Row id="s-title" label="Document title">
                <Input id="s-title" value={s.invoiceTitle} onChange={(e) => up('invoiceTitle', e.target.value)} />
              </Row>
              <Row id="s-prefix" label="Prefix">
                <Input id="s-prefix" value={s.invoicePrefix} onChange={(e) => up('invoicePrefix', e.target.value.toUpperCase())} className="max-w-40 font-mono" />
              </Row>
              <Row id="s-format" label="Number format" hint="Use {PREFIX}, {FY} (26-27), {YYYY}, {MM} and {SEQ}.">
                <Input id="s-format" value={s.invoiceNumberFormat} onChange={(e) => up('invoiceNumberFormat', e.target.value)} className="font-mono" />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Next number looks like <span className="font-mono text-foreground">{preview}</span>
                </p>
              </Row>
              <Row id="s-pad" label="Digits in the sequence">
                <Input id="s-pad" type="number" min="1" max="8" value={s.numberPadding} onChange={(e) => up('numberPadding', Math.min(8, Math.max(1, Number(e.target.value) || 1)))} className="max-w-24" />
              </Row>
              <SwitchRow id="s-reset" label="Restart numbering every financial year" checked={s.resetNumberingYearly} onChange={(v) => up('resetNumberingYearly', v)} />
              <Row id="s-template" label="Layout">
                <Select value={s.invoiceTemplate} onValueChange={(v) => up('invoiceTemplate', v as FinanceSettings['invoiceTemplate'])}>
                  <SelectTrigger id="s-template" className="max-w-56">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CLASSIC">Classic (boxed, HSN column)</SelectItem>
                    <SelectItem value="COMPACT">Compact (simple list)</SelectItem>
                  </SelectContent>
                </Select>
              </Row>
              <SwitchRow id="s-taxbreak" label="Show GST columns and CGST/SGST split" checked={s.showTaxBreakdown} onChange={(v) => up('showTaxBreakdown', v)} />
              <SwitchRow id="s-bank" label="Print bank details" checked={s.showBankDetails} onChange={(v) => up('showBankDetails', v)} />
              {s.showBankDetails && (
                <Row id="s-bankd" label="Bank details">
                  <Textarea id="s-bankd" rows={3} value={s.bankDetails ?? ''} onChange={(e) => up('bankDetails', e.target.value)} placeholder={'State Bank of India, Bistupur\nA/c 1234567890 · IFSC SBIN0001234'} />
                </Row>
              )}
              <Row id="s-terms" label="Terms">
                <Textarea id="s-terms" rows={3} value={s.invoiceTerms ?? ''} onChange={(e) => up('invoiceTerms', e.target.value)} />
              </Row>
              <Row id="s-footer" label="Footer">
                <Input id="s-footer" value={s.invoiceFooter ?? ''} onChange={(e) => up('invoiceFooter', e.target.value)} />
              </Row>
            </Section>
            <Section title="Preview" description="A sample invoice in this format" className="bg-raised/40" contentClassName="p-3 sm:p-5">
              <InvoiceDocument invoice={SAMPLE({ ...s, nextInvoiceNumber: preview })} settings={s} id="invoice-format-preview" />
            </Section>
          </div>
        )}

        {tab === 'fields' && (
          <Section
            title="Custom invoice fields"
            description="Extra details captured on every invoice and printed on it, such as an event name or a PO number."
            actions={
              <Button variant="secondary" size="sm" disabled={s.customFields.length >= 10} onClick={() => up('customFields', [...s.customFields, { key: `field${s.customFields.length + 1}`, label: '', required: false }])}>
                <Plus /> Add field
              </Button>
            }
          >
            {s.customFields.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">No custom fields. Invoices use the standard fields only.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {s.customFields.map((f, i) => (
                  <li key={i} className="grid items-end gap-3 sm:grid-cols-[160px_minmax(0,1fr)_auto_auto]">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={`cf-key-${i}`}>Key</Label>
                      <Input id={`cf-key-${i}`} value={f.key} className="font-mono" onChange={(e) => up('customFields', s.customFields.map((x, j) => (j === i ? { ...x, key: e.target.value.replace(/[^a-zA-Z0-9_]/g, '') } : x)))} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={`cf-label-${i}`}>Label</Label>
                      <Input id={`cf-label-${i}`} value={f.label} placeholder="Event name" onChange={(e) => up('customFields', s.customFields.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                    </div>
                    <div className="flex h-9 items-center gap-2">
                      <Checkbox id={`cf-req-${i}`} checked={f.required} onCheckedChange={(v) => up('customFields', s.customFields.map((x, j) => (j === i ? { ...x, required: v === true } : x)))} />
                      <Label htmlFor={`cf-req-${i}`} className="font-normal">
                        Required to issue
                      </Label>
                    </div>
                    <Button variant="ghost" size="icon" aria-label={`Remove ${f.label || f.key}`} onClick={() => up('customFields', s.customFields.filter((_, j) => j !== i))}>
                      <Trash />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}

        {tab === 'dashboard' && (
          <div className="grid items-start gap-6 xl:grid-cols-2">
            {(['kpis', 'widgets'] as const).map((list) => (
              <Section key={list} flush title={list === 'kpis' ? 'KPI cards' : 'Panels'} description={list === 'kpis' ? 'Choose which figures appear and in what order.' : 'Choose the panels below the figures.'}>
                <ul className="divide-y" aria-label={list === 'kpis' ? 'KPI cards' : 'Panels'}>
                  {s.dashboard[list].map((c, i) => {
                    const label = (list === 'kpis' ? KPI_LABELS : WIDGET_LABELS)[c.key] ?? c.key;
                    return (
                      <li key={c.key} className="flex items-center gap-3 px-5 py-2.5">
                        <Switch id={`card-${c.key}`} checked={c.visible} onCheckedChange={(v) => toggleCard(list, c.key, v)} />
                        <Label htmlFor={`card-${c.key}`} className={cn('flex-1 font-normal', !c.visible && 'text-muted-foreground')}>
                          {label}
                        </Label>
                        <Button variant="ghost" size="icon-sm" aria-label={`Move ${label} up`} disabled={i === 0} onClick={() => move(list, i, -1)}>
                          <ArrowUp />
                        </Button>
                        <Button variant="ghost" size="icon-sm" aria-label={`Move ${label} down`} disabled={i === s.dashboard[list].length - 1} onClick={() => move(list, i, 1)}>
                          <ArrowDown />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </Section>
            ))}
          </div>
        )}

        {tab === 'modules' && (
          <Section title="Finance modules" description="Turn off the parts of finance this society does not use. Data is kept; menus and pages hide.">
            <SwitchRow id="m-inv" label="Invoicing" hint="Invoices, receipts and receivables" checked={s.modules.invoicing} onChange={(v) => up('modules', { ...s.modules, invoicing: v })} />
            <SwitchRow id="m-exp" label="Expenses" hint="Expenses, vendor bills and payables" checked={s.modules.expenses} onChange={(v) => up('modules', { ...s.modules, expenses: v })} />
            <SwitchRow id="m-acc" label="Accounting" hint="Vouchers, chart of accounts and ledgers" checked={s.modules.accounting} onChange={(v) => up('modules', { ...s.modules, accounting: v })} />
            <SwitchRow id="m-rep" label="Reports" hint="Financial statements and periodic reports" checked={s.modules.reports} onChange={(v) => up('modules', { ...s.modules, reports: v })} />
            <p className="border-t pt-4 text-xs text-muted-foreground">
              To switch the whole finance portal off for the society, use Administration → Society → Modules.
            </p>
          </Section>
        )}

        {tab === 'permissions' && <PermissionsTab />}
      </div>

      {tab !== 'permissions' && (
        <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex flex-wrap items-center justify-end gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur-[2px] sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          {error && (
            <p role="alert" className="mr-auto text-[13px] text-destructive">
              {error}
            </p>
          )}
          {dirty && !error && <p className="mr-auto text-[13px] text-subtle">Unsaved changes</p>}
          <Button variant="ghost" disabled={!dirty} onClick={() => setS(initial)}>
            Discard
          </Button>
          <Button onClick={submit} disabled={!dirty} loading={save.isPending}>
            Save settings
          </Button>
        </div>
      )}
    </>
  );
}

function SettingsContent() {
  const q = useFinanceSettings();
  return (
    <>
      <PageHeader title="Finance settings" description="How billing and accounting work for this society." />
      {q.error ? (
        <Section>
          <ErrorState error={q.error} onRetry={q.refetch} />
        </Section>
      ) : !q.data ? (
        <Section>
          <LoadingRows />
        </Section>
      ) : (
        <SettingsForm key={JSON.stringify(q.data)} initial={q.data} />
      )}
    </>
  );
}

export function FinanceSettingsPage() {
  return (
    <Gate permission="SETTINGS_MANAGE">
      <React.Suspense>
        <SettingsContent />
      </React.Suspense>
    </Gate>
  );
}
