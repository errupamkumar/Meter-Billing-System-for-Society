/**
 * Configurable maintenance billing: the live preview on "Bill format and rules" must follow the same
 * rules the server applies (bill numbers, FY labels, interest label, amount in words), and maintenance
 * billing must have exactly one home: the finance portal, not the admin menu as well.
 */
import { describe, expect, it } from 'vitest';
import {
  formatBillNumber,
  fyLabel,
  interestLabel,
  interestSummary,
  numberInWords,
  rupeesInWords,
  sampleBill,
  validateBillNumberFormat,
  withSociety,
} from '@/features/billing/bill-format';
import { monthlyCharge } from '@/features/billing/api';
import { PORTALS, visibleGroups } from '@/config/navigation';
import type { BillingProfile } from '@/types/api';

const OCT_2026 = new Date(2026, 9, 1);

const profile: BillingProfile = {
  billNumberFormat: '{SEQ}/{FY}',
  billNumberPrefix: null,
  billNumberPadding: 1,
  fyStartMonth: 4,
  billDateRule: 'FIRST_OF_PERIOD',
  dueRule: 'DAY_OF_MONTH',
  dueDayOfMonth: 15,
  interestMethod: 'ANNUAL_RATE_MONTHLY',
  interestRateAnnual: 21,
  interestFixedAmount: 0,
  interestGraceDays: 0,
  interestLabel: 'Interest@{RATE}%',
  interestRounding: 'NEAREST_RUPEE',
  gstApplicable: false,
  lineRounding: 'NEAREST_RUPEE',
  totalRounding: 'NEAREST_RUPEE',
  layout: 'SOCIETY_STANDARD',
  billTitle: 'Maintenance Bill',
  registrationNumber: null,
  unitLabel: 'Flat No',
  commercialUnitLabel: 'Shop No',
  showZeroLines: true,
  notes: null,
  payeeName: null,
  bankDetails: null,
  signatoryFor: 'For {SOCIETY}',
  signatoryTitle: 'Hon. Chairman/Secretary/Treasurer',
  footerNote: 'This is a computer-generated document. No signature is required.',
  maxInterestRateAnnual: 21,
  maxPercentOfHead: 10,
};

describe('bill numbers (same as the server)', () => {
  it('reproduces the client format 139/26-27', () => {
    expect(formatBillNumber(profile, { date: OCT_2026, unit: '1', seq: 139 })).toBe('139/26-27');
  });
  it('supports prefix, unit, year, month and padding', () => {
    expect(formatBillNumber({ ...profile, billNumberFormat: 'ARG/{FY}/{UNIT}-{SEQ}', billNumberPadding: 4 }, { date: OCT_2026, unit: 'A-101', seq: 7 })).toBe(
      'ARG/26-27/A-101-0007',
    );
    expect(formatBillNumber({ ...profile, billNumberFormat: '{PREFIX}-{YYYY}-{MM}-{SEQ}', billNumberPrefix: 'MB', billNumberPadding: 3 }, { date: OCT_2026, unit: '', seq: 5 })).toBe(
      'MB-2026-10-005',
    );
  });
  it('labels the Indian financial year', () => {
    expect(fyLabel(new Date(2026, 3, 1), 4)).toBe('26-27');
    expect(fyLabel(new Date(2027, 2, 31), 4)).toBe('26-27');
    expect(fyLabel(new Date(2026, 2, 31), 1)).toBe('2026');
  });
  it('refuses formats that could repeat numbers or contain unknown tokens', () => {
    expect(validateBillNumberFormat('{SEQ}/{FY}')).toBeNull();
    expect(validateBillNumberFormat('{FY}/{UNIT}')).toMatch(/\{SEQ\}/);
    expect(validateBillNumberFormat('{SEQ}/{DATE}')).toMatch(/Unknown token/);
    expect(validateBillNumberFormat('<b>{SEQ}')).toMatch(/letters, digits/);
    expect(validateBillNumberFormat('')).toMatch(/Enter/);
  });
});

describe('printed text', () => {
  it('fills the interest rate and society name', () => {
    expect(interestLabel('Interest@{RATE}%', 21)).toBe('Interest@21%');
    expect(interestLabel('Interest @ {RATE}% p.a.', 10.5)).toBe('Interest @ 10.5% p.a.');
    expect(interestLabel('', 21)).toBe('Delayed payment charges');
    expect(withSociety('For {SOCIETY}', 'Shanti Kunj CHS Ltd')).toBe('For Shanti Kunj CHS Ltd');
  });
  it('writes amounts in words the Indian way, like the server', () => {
    expect(rupeesInWords(3284)).toBe('Rupees Three Thousand Two Hundred Eighty-Four Only');
    expect(rupeesInWords(120.5)).toBe('Rupees One Hundred Twenty and Fifty Paise Only');
    expect(numberInWords(2547890)).toBe('Twenty-Five Lakh Forty-Seven Thousand Eight Hundred Ninety');
    expect(numberInWords(123456789)).toBe('Twelve Crore Thirty-Four Lakh Fifty-Six Thousand Seven Hundred Eighty-Nine');
    expect(rupeesInWords(0)).toBe('Rupees Zero Only');
  });
  it('explains the interest rule in plain language', () => {
    expect(interestSummary(profile)).toMatch(/21% a year .* monthly \(1\.75% a month\)/);
    expect(interestSummary({ ...profile, interestMethod: 'NONE' })).toMatch(/No interest/);
    expect(interestSummary({ ...profile, interestMethod: 'FLAT_PERCENT', interestGraceDays: 5 }, 2)).toMatch(/2% .*5 days' grace/);
  });
});

describe('charge heads', () => {
  it('bills annual area rates monthly, as on the client sheet', () => {
    expect(Math.round(monthlyCharge(2.5, 370, 'ANNUAL'))).toBe(77);
    expect(Math.round(monthlyCharge(7.5, 370, 'ANNUAL'))).toBe(231);
    expect(monthlyCharge(1200, 1, 'MONTHLY')).toBe(1200);
    expect(monthlyCharge(300, 1, 'QUARTERLY')).toBe(100);
    expect(monthlyCharge(100, 1, null)).toBe(100);
  });
  it('previews the client bill: 1628 current + 28 interest + 1628 outstanding = 3284', () => {
    const bill = sampleBill(profile, { name: 'Shanti Kunj CHS Ltd' }, new Date(2026, 9, 20));
    expect(bill.currentCharges).toBe(1628);
    expect(bill.delayedPaymentCharges).toBe(28);
    expect(bill.amountDue).toBe(3284);
    expect(bill.billDate).toBe('2026-10-01');
    expect(bill.dueDate).toBe('2026-10-15');
    expect(bill.interestLabel).toBe('Interest@21%');
    expect(bill.details.map((l) => l.description)).toContain('Parking Charges');
    expect(sampleBill({ ...profile, showZeroLines: false }, { name: 'X' }).details.map((l) => l.description)).not.toContain('Parking Charges');
  });
});

describe('one home for maintenance billing', () => {
  const hrefs = (role: keyof typeof PORTALS) => PORTALS[role].groups.flatMap((g) => g.items.map((i) => i.href));

  it('no page appears in both the admin and the finance menus', () => {
    const admin = new Set(hrefs('admin').filter((h) => h.startsWith('/admin')));
    const finance = hrefs('finance').filter((h) => h.startsWith('/finance')); // not the 'Back to administration' link
    for (const h of finance) expect(admin.has(h)).toBe(false);
    for (const old of ['/admin/collections', '/admin/billing', '/admin/transactions', '/admin/settings']) {
      expect(hrefs('admin')).not.toContain(old);
    }
  });

  it('admins reach billing through a single link into the finance portal', () => {
    expect(hrefs('admin')).toContain('/finance/maintenance/collections');
    expect(hrefs('finance')).toEqual(
      expect.arrayContaining([
        '/finance/maintenance/collections',
        '/finance/maintenance/generate',
        '/finance/maintenance/monthly-run',
        '/finance/maintenance/receipts',
        '/finance/maintenance/charge-heads',
        '/finance/maintenance/unit-charges',
        '/finance/maintenance/bill-format',
      ]),
    );
  });

  it('maintenance pages follow billing permissions, so they work with accounting off', () => {
    const billingOnly = ['FINANCE_VIEW', 'BILL_GENERATE'];
    const groups = visibleGroups(PORTALS.finance, { BILLING: true }, 'BILLING_USER', (item) => {
      const perms = item.billing ? billingOnly : []; // accounting off: no finance permissions
      const needed = item.permission === undefined ? [] : Array.isArray(item.permission) ? item.permission : [item.permission];
      return needed.length === 0 || needed.some((p) => perms.includes(p));
    });
    const visible = groups.flatMap((g) => g.items.map((i) => i.href));
    expect(visible).toContain('/finance/maintenance/generate');
    expect(visible).not.toContain('/finance/invoices');
    expect(visible).not.toContain('/finance/dashboard');
  });

  it('a society with billing switched off sees no maintenance pages', () => {
    const groups = visibleGroups(PORTALS.finance, { BILLING: false }, 'ACCOUNTANT', () => true);
    expect(groups.flatMap((g) => g.items.map((i) => i.href)).some((h) => h.startsWith('/finance/maintenance'))).toBe(false);
  });
});
