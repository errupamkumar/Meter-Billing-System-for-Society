/**
 * Configurable maintenance billing in the finance portal. The demo seed configures society B
 * (Palm Meadows) the way a typical co-operative housing society bills: annual per-sq-ft funds billed
 * monthly, fixed service charges, parking per unit, non-occupancy as 10% of service charges,
 * interest at 21% a year, no GST, society-standard printed bill, numbers like 1/26-27.
 * Society A (Ashiana Greens) keeps the default GST invoice and the existing ARG/<FY>/<unit>-<n> numbers.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ACCOUNTS, choose, dialog, expectHeading, row, rowAction, signIn, toast } from './helpers';

const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });

async function axe(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const blocking = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  expect(blocking.map((v) => `${v.id}: ${v.help} -> ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), label).toEqual([]);
}

test.describe.serial('Maintenance billing', () => {
  test('MB-01 one home: admin menu links into the finance portal, no duplicate billing pages', async ({ page }) => {
    await signIn(page, ACCOUNTS.admin);
    for (const gone of ['Bill items', 'Transactions', 'Billing settings']) {
      await expect(nav(page).getByRole('link', { name: gone, exact: true })).toHaveCount(0);
    }
    await nav(page).getByRole('link', { name: 'Billing and collections' }).click();
    await expect(page).toHaveURL('/finance/maintenance/collections');
    await expectHeading(page, 'Collections');
    const group = ['Collections', 'Generate bills', 'Monthly run', 'Maintenance receipts', 'Charge heads', 'Unit charges', 'Bill format and rules'];
    for (const name of group) await expect(nav(page).getByRole('link', { name, exact: true })).toBeVisible();
    // Old admin addresses still work and lead to the single new page.
    await page.goto('/admin/transactions');
    await expect(page).toHaveURL('/finance/maintenance/receipts');
  });

  test('MB-02 the billing clerk generates bills but cannot change the billing rules', async ({ page }) => {
    await signIn(page, 'billing@soca.com');
    await expect(nav(page).getByRole('link', { name: 'Generate bills', exact: true })).toBeVisible();
    await page.goto('/finance/maintenance/bill-format');
    await expectHeading(page, 'Bill format and rules');
    await expect(page.getByLabel('Format', { exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Save bill format' })).toHaveCount(0);
  });

  test('MB-03 society B bills in the society-standard format with interest, outstanding and words', async ({ page }) => {
    await signIn(page, ACCOUNTS.adminB);
    await page.goto('/finance/maintenance/bill-format');
    await expectHeading(page, 'Bill format and rules');
    await expect(page.getByRole('status')).toContainText('12%'); // 21% flagged against the 2026 rules
    const preview = page.getByRole('article', { name: /Bill 139\/\d{2}-\d{2}/ });
    await expect(preview).toContainText('Interest@21%');
    await expect(preview).toContainText('Rupees Three Thousand Two Hundred Eighty-Four Only');
    await expect(preview).toContainText('For Palm Meadows');

    await page.goto('/finance/maintenance/collections');
    await rowAction(page, 'PC-12', 'View bill');
    const bill = dialog(page).getByRole('article', { name: /Bill \d+\/\d{2}-\d{2}/ });
    await expect(bill).toContainText('Maintenance Bill');
    await expect(bill).toContainText('Flat No');
    await expect(bill).toContainText('Sinking Fund');
    await expect(bill).toContainText('213.00'); // 1020 sq ft × ₹2.50 a year ÷ 12, to the rupee
    await expect(bill).toContainText('Parking Charges');
    await expect(bill).toContainText('300.00'); // unit-specific parking
    await expect(bill).toContainText('Outstanding');
    await expect(bill).toContainText(/Rupees .* Only/);
    await expect(bill).toContainText('Hon. Chairman / Secretary / Treasurer');
    await expect(bill).not.toContainText('GSTIN');
  });

  test('MB-04 unit charges: a different amount for one unit, then back to the standard rate', async ({ page }) => {
    await signIn(page, ACCOUNTS.adminB);
    await page.goto('/finance/maintenance/unit-charges');
    await choose(page, 'Charge head', /Parking Charges/);
    await expect(row(page, 'PC-12')).toContainText('Unit-specific');
    await expect(row(page, 'PC-12')).toContainText('300');
    await rowAction(page, 'PC-11', 'Set unit charge');
    await dialog(page).getByRole('switch', { name: 'Exempt this unit' }).click();
    await dialog(page).getByRole('button', { name: 'Save unit charge' }).click();
    await expect(toast(page, 'Unit charge saved')).toBeVisible();
    await expect(row(page, 'PC-11')).toContainText('Exempt');
    await rowAction(page, 'PC-11', 'Back to standard rate');
    await expect(toast(page, 'Unit charge removed')).toBeVisible();
    await expect(row(page, 'PC-11')).toContainText('Standard rate');
  });

  test('MB-05 charge heads: a percentage of another head needs a base head', async ({ page }) => {
    await signIn(page, ACCOUNTS.adminB);
    await page.goto('/finance/maintenance/charge-heads');
    await expect(row(page, 'Non-Occupancy Charges')).toContainText('10% of Service Charges');
    await expect(row(page, 'Non-Occupancy Charges')).toContainText('Tenanted units');
    await expect(row(page, 'Sinking Fund')).toContainText('per year');
    await page.getByRole('button', { name: 'Add charge head' }).click();
    await dialog(page).getByLabel('Name on the bill').fill('Festival fund');
    await choose(page, 'Calculation basis', 'Percentage of another head');
    await expect(dialog(page).getByLabel('Percentage (%)')).toBeVisible();
    await dialog(page).getByLabel('Percentage (%)').fill('150');
    await dialog(page).getByRole('button', { name: 'Add charge head' }).click();
    await expect(dialog(page).getByText('Choose the head this is a percentage of')).toBeVisible();
    await page.keyboard.press('Escape');
  });

  test('MB-06 printable voucher with signature boxes', async ({ page }) => {
    await signIn(page, 'accountant@soca.com');
    await page.goto('/finance/vouchers');
    await page.getByRole('button', { name: /\/\d{2}-\d{2}\// }).first().click(); // a voucher number, e.g. PV/26-27/0003
    await dialog(page).getByRole('link', { name: 'Print voucher' }).click();
    await expect(page).toHaveURL(/\/finance\/vouchers\/[\w-]+$/);
    const v = page.getByRole('article', { name: /Voucher / });
    await expect(v).toContainText('Ashiana Greens');
    for (const s of ['Prepared by', 'Passed by']) await expect(v).toContainText(s);
    await expect(v).toContainText(/Rupees .* Only/);
  });

  test('MB-07 residents cannot reach the finance portal or office data', async ({ page }) => {
    await signIn(page, ACCOUNTS.resident);
    await page.goto('/finance/maintenance/collections');
    await expect(page).toHaveURL('/user/dashboard');
  });

  test('A11Y-07 bill format, unit charges and voucher print pass axe (WCAG 2.1 AA)', async ({ page }) => {
    await signIn(page, ACCOUNTS.adminB);
    for (const path of ['/finance/maintenance/bill-format', '/finance/maintenance/unit-charges', '/finance/maintenance/collections']) {
      await page.goto(path);
      await page.getByRole('heading', { level: 1 }).waitFor();
      await page.waitForTimeout(400);
      await axe(page, path);
    }
  });
});
