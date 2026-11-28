/**
 * Finance and accounting module: client-side totals must match how the server posts them, voucher
 * entry must refuse unbalanced entries, financial-year periods follow the Indian April–March year,
 * and the finance portal shows only what the role and modules allow.
 */
import { describe, expect, it } from 'vitest';
import { invoiceTotals } from '@/features/finance/invoice-editor-page';
import { voucherTotals } from '@/features/finance/vouchers-page';
import { fyLabel, fyStart, presetRange, shiftAnchor } from '@/features/finance/period';
import { canEnterPortal } from '@/lib/auth/session';
import { PORTALS, visibleGroups, type NavItem } from '@/config/navigation';

describe('invoice totals (same rounding as the server)', () => {
  it('splits GST into CGST and SGST within the state', () => {
    const t = invoiceTotals(
      [
        { quantity: 1, rate: 1000, taxRate: 18 },
        { quantity: 1, rate: 500, taxRate: 0 },
      ],
      false,
    );
    expect(t).toEqual({ subtotal: 1500, tax: 180, cgst: 90, sgst: 90, igst: 0, total: 1680 });
  });

  it('charges IGST across states and rounds each line to paise', () => {
    const t = invoiceTotals([{ quantity: 3, rate: 33.33, taxRate: 18 }], true);
    expect(t.subtotal).toBe(99.99);
    expect(t.igst).toBe(18);
    expect(t.cgst).toBe(0);
    expect(t.total).toBe(117.99);
  });

  it('keeps CGST + SGST equal to the tax when the tax is an odd number of paise', () => {
    const t = invoiceTotals([{ quantity: 1, rate: 10.05, taxRate: 5 }], false);
    expect(t.tax).toBe(0.5);
    expect(t.cgst + t.sgst).toBeCloseTo(t.tax, 10);
  });

  it('treats empty cells as zero while typing', () => {
    expect(invoiceTotals([{ quantity: null, rate: undefined, taxRate: NaN }], false).total).toBe(0);
  });
});

describe('voucher entry', () => {
  it('is ready to post only when debits equal credits and are not zero', () => {
    expect(voucherTotals([{ debit: 10000 }, { credit: 10000 }]).balanced).toBe(true);
    expect(voucherTotals([{ debit: 10000 }, { credit: 9000 }])).toMatchObject({ balanced: false, diff: 1000 });
    expect(voucherTotals([{}, {}]).balanced).toBe(false);
  });

  it('adds up decimals without floating-point drift', () => {
    expect(voucherTotals([{ debit: 0.1 }, { debit: 0.2 }, { credit: 0.3 }]).balanced).toBe(true);
  });
});

describe('financial-year periods', () => {
  it('starts the Indian financial year in April', () => {
    expect(fyStart(new Date(2026, 10, 28)).toDateString()).toBe(new Date(2026, 3, 1).toDateString());
    expect(fyStart(new Date(2027, 1, 10)).toDateString()).toBe(new Date(2026, 3, 1).toDateString());
    expect(fyLabel(new Date(2026, 10, 28))).toBe('FY 2026–27');
    expect(fyLabel(new Date(2026, 10, 28), 1)).toBe('FY 2026');
  });

  it('builds presets from the current date', () => {
    const now = new Date(2026, 10, 28);
    expect(presetRange('thisMonth', now)).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(presetRange('lastMonth', now)).toEqual({ from: '2026-10-01', to: '2026-10-31' });
    expect(presetRange('thisFy', now)).toEqual({ from: '2026-04-01', to: '2027-03-31' });
    expect(presetRange('lastFy', now)).toEqual({ from: '2025-04-01', to: '2026-03-31' });
    expect(presetRange('thisQuarter', now)).toEqual({ from: '2026-10-01', to: '2026-12-31' });
  });

  it('moves the dashboard period by a day, month or year', () => {
    expect(shiftAnchor('2026-03-31', 'MONTH', -1)).toBe('2026-02-01');
    expect(shiftAnchor('2026-11-28', 'DAY', 1)).toBe('2026-11-29');
    expect(shiftAnchor('2026-11-28', 'YEAR', -1)).toBe('2025-11-28');
  });
});

describe('finance portal access', () => {
  it('lets finance roles and society admins in, and nobody else', () => {
    expect(canEnterPortal('finance', 'finance')).toBe(true);
    expect(canEnterPortal('admin', 'finance')).toBe(true);
    expect(canEnterPortal('staff', 'finance')).toBe(false);
    expect(canEnterPortal('resident', 'finance')).toBe(false);
    expect(canEnterPortal('finance', 'admin')).toBe(false);
  });

  const visibleFor = (permissions: string[], modules: Record<string, boolean> = {}) => {
    const filter = (i: NavItem) => {
      const needed = i.permission === undefined ? [] : Array.isArray(i.permission) ? i.permission : [i.permission];
      return (needed.length === 0 || needed.some((p) => permissions.includes(p))) && (!i.financeModule || modules[i.financeModule] !== false);
    };
    return visibleGroups(PORTALS.finance, undefined, 'VIEWER', filter).flatMap((g) => g.items.map((i) => i.label));
  };

  it('shows a viewer the dashboard and reports but no settings', () => {
    const items = visibleFor(['FINANCE_VIEW', 'REPORTS_VIEW']);
    expect(items).toContain('Financial statements');
    expect(items).toContain('Ledger');
    expect(items).not.toContain('Finance settings');
    expect(items).not.toContain('Back to administration');
  });

  it('hides a module that the society turned off', () => {
    expect(visibleFor(['FINANCE_VIEW', 'REPORTS_VIEW'], { reports: false })).not.toContain('Financial statements');
    expect(visibleFor(['FINANCE_VIEW'], { expenses: false })).not.toContain('Expenses');
  });

  it('links society admins to finance from their own sidebar', () => {
    const admin = visibleGroups(PORTALS.admin, undefined, 'ADMIN').flatMap((g) => g.items.map((i) => i.href));
    expect(admin).toContain('/finance/dashboard');
  });
});
