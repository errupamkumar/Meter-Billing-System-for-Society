import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ACCOUNTS, choose, dialog, expectHeading, row, signIn, toast, uid } from './helpers';

/**
 * Finance and accounting module (Tally-style billing and books). Runs on the demo seed, which adds
 * accountant@soca.com, billing@soca.com and viewer@soca.com plus invoices, expenses and vouchers.
 */
const id = uid();
const FIN = { accountant: 'accountant@soca.com', billing: 'billing@soca.com', viewer: 'viewer@soca.com' };

async function axe(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const blocking = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  expect(blocking.map((v) => `${v.id}: ${v.help} -> ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), label).toEqual([]);
}

const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });

/** Pick an option from a select inside the open dialog (the page behind may have a field with the same label). */
async function chooseInDialog(page: Page, label: string, option: string | RegExp) {
  await dialog(page).getByLabel(label, { exact: true }).click();
  await page.getByRole('option', { name: option }).click();
}

test.describe('Finance roles and navigation', () => {
  test('FIN-01 each finance role lands in the finance portal and sees only what it may use', async ({ page, browser }) => {
    await signIn(page, FIN.viewer);
    await expect(page).toHaveURL('/finance/dashboard');
    await expect(nav(page).getByRole('link', { name: 'Financial statements' })).toBeVisible();
    await expect(nav(page).getByRole('link', { name: 'Finance settings' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'New invoice' })).toHaveCount(0);

    const billing = await (await browser.newContext()).newPage();
    await signIn(billing, FIN.billing);
    await expect(nav(billing).getByRole('link', { name: 'Invoices' })).toBeVisible();
    await expect(nav(billing).getByRole('link', { name: 'Vouchers and day book' })).toHaveCount(0);
    await expect(nav(billing).getByRole('link', { name: 'Financial statements' })).toHaveCount(0);
    await billing.context().close();

    const admin = await (await browser.newContext()).newPage();
    await signIn(admin, ACCOUNTS.admin);
    await nav(admin).getByRole('link', { name: 'Finance and accounts' }).click();
    await expect(admin).toHaveURL('/finance/dashboard');
    await expect(nav(admin).getByRole('link', { name: 'Finance settings' })).toBeVisible();
    await nav(admin).getByRole('link', { name: 'Back to administration' }).click();
    await expect(admin).toHaveURL('/admin/dashboard');
    await admin.context().close();

    const resident = await (await browser.newContext()).newPage();
    await signIn(resident, ACCOUNTS.resident);
    await resident.goto('/finance/dashboard');
    await expect(resident).toHaveURL('/user/dashboard');
    await resident.context().close();
  });

  test('FIN-02 dashboard: KPI cards compared with the previous period, by day, month and year', async ({ page }) => {
    await signIn(page, FIN.accountant);
    await expectHeading(page, 'Finance dashboard');
    for (const label of ['Total revenue', 'Total expenses', 'Outstanding receivables', 'Invoices and bills raised']) {
      await expect(page.getByLabel('Key figures').getByText(label, { exact: true })).toBeVisible();
    }
    await expect(page.getByText(/compared with \w+ \d{4}/)).toBeVisible();
    await page.getByRole('button', { name: 'Year', exact: true }).click();
    await expect(page.locator('[aria-live=\"polite\"]').getByText(/^FY \d{4}–\d{2}$/)).toBeVisible();
    await page.getByRole('button', { name: 'Day', exact: true }).click();
    await page.getByRole('button', { name: 'Previous period' }).click();
    await expect(page.getByRole('button', { name: 'Back to today' })).toBeVisible();
    await expect(page.getByRole('img', { name: /Revenue and expenses by period/ })).toBeVisible();
  });
});

test.describe.serial('Billing and books', () => {
  test('FIN-03 billing user raises an invoice; totals and GST add up as they type; it is posted when issued', async ({ page }) => {
    await signIn(page, FIN.billing);
    await page.goto('/finance/invoices/new');
    await page.getByRole('button', { name: 'Save and issue' }).click();
    await expect(page.getByText('Choose the customer').first()).toBeVisible();
    await expect(page.getByText('Describe the item').first()).toBeVisible();

    await choose(page, 'Customer', /^Sharma Caterers/);
    await page.getByLabel('Line 1 description').fill(`Hall hire QA ${id}`);
    await page.getByLabel('Line 1 quantity').fill('2');
    await page.getByLabel('Line 1 rate').fill('1500');
    await page.getByLabel('Line 1 GST percent').fill('18');
    await expect(page.getByTestId('invoice-total')).toHaveText('₹3,540.00');
    await page.getByLabel('Line 1 GST percent').press('Enter'); // adds a line
    await page.getByLabel('Line 2 description').fill('Cleaning deposit');
    await page.getByLabel('Line 2 rate').fill('500');
    await page.getByLabel('Line 2 GST percent').fill('0');
    await expect(page.getByTestId('invoice-total')).toHaveText('₹4,040.00');
    await page.getByRole('button', { name: 'Save and issue' }).click();
    await expect(toast(page, /Invoice INV\/\d{2}-\d{2}\/\d{4} issued/)).toBeVisible();
    await expect(page).toHaveURL(/\/finance\/invoices\/[\w-]+$/);
    const doc = page.getByRole('article', { name: /Invoice INV\// });
    await expect(doc).toContainText('Tax invoice');
    await expect(doc).toContainText('GSTIN 20AAACA1234F1Z5'); // supplier GSTIN from the society's company
    await expect(doc).toContainText('CGST');
    await expect(page.getByText('Unpaid')).toBeVisible();

    await page.getByRole('button', { name: 'Record receipt' }).click();
    await dialog(page).getByLabel('Amount (₹)').fill('5000');
    await dialog(page).getByRole('button', { name: 'Record receipt' }).click();
    await expect(dialog(page).getByText(/The balance is ₹4,040.00/)).toBeVisible();
    await dialog(page).getByLabel('Amount (₹)').fill('4040');
    await dialog(page).getByLabel('Reference').fill(`UPI-${id}`);
    await dialog(page).getByRole('button', { name: 'Record receipt' }).click();
    await expect(toast(page, 'Receipt of ₹4,040.00 recorded')).toBeVisible();
    await expect(page.getByText('Paid', { exact: true })).toBeVisible();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download PDF' }).click();
    expect((await download).suggestedFilename()).toMatch(/^Invoice-INV-\d{2}-\d{2}-\d{4}\.pdf$/);
  });

  test('FIN-04 accountant records a vendor bill, then pays it (accounts payable)', async ({ page }) => {
    await signIn(page, FIN.accountant);
    await page.goto('/finance/expenses');
    await page.getByRole('button', { name: 'Record expense' }).click();
    await chooseInDialog(page, 'Category', /^Repairs and maintenance/);
    await dialog(page).getByLabel('Description').fill(`Lift door repair QA ${id}`);
    await dialog(page).getByLabel('Amount before GST (₹)').fill('4000');
    await dialog(page).getByLabel('GST %').fill('18');
    await expect(dialog(page).getByText('₹4,720.00')).toBeVisible();
    await chooseInDialog(page, 'Paid from', 'Not paid yet (vendor bill)');
    await dialog(page).getByRole('button', { name: 'Record expense' }).click();
    await expect(dialog(page).getByText('Choose the vendor you owe')).toBeVisible();
    await chooseInDialog(page, 'Vendor', 'Raju Plumbing Works');
    await dialog(page).getByRole('button', { name: 'Record expense' }).click();
    await expect(toast(page, /Expense EXP\/\d{2}-\d{2}\/\d{4} recorded/)).toBeVisible();
    const r = row(page, `Lift door repair QA ${id}`);
    await expect(r).toContainText('To pay');

    await page.goto('/finance/payables');
    await expect(row(page, 'Raju Plumbing Works')).toBeVisible();

    await page.goto('/finance/expenses');
    await row(page, `Lift door repair QA ${id}`).getByRole('button', { name: /Actions for/ }).click();
    await page.getByRole('menuitem', { name: 'Record payment' }).click();
    await dialog(page).getByRole('button', { name: 'Record payment' }).click();
    await expect(toast(page, /Payment recorded for EXP\//)).toBeVisible();
    await expect(row(page, `Lift door repair QA ${id}`)).toContainText('Paid');
  });

  test('FIN-05 journal voucher cannot be posted until debits equal credits; it can be cancelled with a reason', async ({ page }) => {
    await signIn(page, FIN.accountant);
    await page.goto('/finance/vouchers');
    await page.getByRole('button', { name: 'New voucher' }).click();
    await dialog(page).getByLabel('Narration').fill(`Bank charges QA ${id}`);
    await chooseInDialog(page, 'Line 1 account', /Bank charges/);
    await dialog(page).getByLabel('Line 1 debit').fill('120');
    await chooseInDialog(page, 'Line 2 account', /3100 · Bank account/);
    await dialog(page).getByLabel('Line 2 credit').fill('100');
    await expect(dialog(page).getByText(/Difference ₹20.00/)).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Post voucher' })).toBeDisabled();
    await dialog(page).getByLabel('Line 2 credit').fill('120');
    await expect(dialog(page).getByText('Debits equal credits. Ready to post.')).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Post voucher' }).click();
    await expect(toast(page, /Voucher JV\/\d{2}-\d{2}\/\d{4} posted/)).toBeVisible();

    await page.getByRole('searchbox', { name: 'Search vouchers' }).fill(`QA ${id}`);
    await row(page, `Bank charges QA ${id}`).getByRole('button', { name: /JV\// }).click();
    await dialog(page).getByRole('button', { name: 'Cancel voucher' }).click();
    await page.getByLabel('Reason').fill('Entered twice');
    await page.getByRole('button', { name: 'Cancel voucher' }).last().click();
    await expect(toast(page, /Voucher JV\/.* cancelled/)).toBeVisible();
    await expect(row(page, `Bank charges QA ${id}`)).toHaveCount(0); // cancelled vouchers are hidden by default
    await page.getByRole('switch', { name: 'Show cancelled' }).click();
    await expect(row(page, `Bank charges QA ${id}`)).toContainText('Cancelled');
  });

  test('FIN-06 statements are generated from the books and tie out', async ({ page }) => {
    await signIn(page, FIN.viewer);
    await page.goto('/finance/reports');
    await expect(page.getByRole('table', { name: 'Direct income', exact: true })).toBeVisible();
    await expect(page.getByText(/Net (surplus|deficit)/)).toBeVisible();
    await page.getByRole('tab', { name: 'Balance sheet' }).click();
    await expect(page.getByText('Balanced: assets equal liabilities, capital and surplus.')).toBeVisible();
    await page.getByRole('tab', { name: 'Trial balance' }).click();
    await expect(page.getByText('Debits equal credits')).toBeVisible();
    await page.getByRole('tab', { name: 'Cash flow' }).click();
    await expect(page.getByText('Closing cash and bank')).toBeVisible();
    await expect(page.getByRole('table', { name: 'Investing activities' })).toBeVisible();

    await page.goto('/finance/reports/periodic');
    await page.getByRole('button', { name: 'Daily' }).click();
    await expect(page.getByRole('table', { name: 'Periodic summary' })).toBeVisible();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export CSV' }).click();
    expect((await download).suggestedFilename()).toMatch(/^metermaestro-summary-day-.*\.csv$/);

    await page.goto('/finance/ledger');
    await expect(page.getByRole('table', { name: /Ledger of Bank account/ })).toContainText('Opening balance');
  });

  test('FIN-07 chart of accounts: add a ledger, it shows under its group, delete it', async ({ page }) => {
    await signIn(page, FIN.accountant);
    await page.goto('/finance/accounts');
    await page.getByRole('button', { name: 'New account' }).click();
    await dialog(page).getByLabel('Code').fill(`9${id.slice(0, 3).replace(/\D/g, '1')}`);
    await dialog(page).getByLabel('Name').fill(`Garden QA ${id}`);
    await chooseInDialog(page, 'Group', /^Indirect expenses/);
    await dialog(page).getByRole('button', { name: 'Add account' }).click();
    await expect(toast(page, `Garden QA ${id} added`)).toBeVisible();
    await expect(page.getByRole('table', { name: 'Expenses' })).toContainText(`Garden QA ${id}`);
    await page.getByRole('button', { name: `Actions for Garden QA ${id}` }).click();
    await page.getByRole('menuitem', { name: 'Delete account' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete account' }).click();
    await expect(toast(page, 'Account deleted')).toBeVisible();
  });
});

test.describe.serial('Configuration', () => {
  test('FIN-08 admin configures the invoice format and approval workflow', async ({ page, browser }) => {
    await signIn(page, ACCOUNTS.admin);
    await page.goto('/finance/settings?tab=format');
    await page.getByLabel('Prefix').fill('HALL');
    await page.getByLabel('Number format').fill('{PREFIX}-{YYYY}-{SEQ}');
    await expect(page.getByText(/^HALL-\d{4}-0001$/).first()).toBeVisible();
    await expect(page.getByRole('article', { name: /Invoice HALL-/ })).toBeVisible(); // live preview
    await page.getByRole('tab', { name: 'Workflow and defaults' }).click();
    await page.getByRole('switch', { name: 'Invoices need approval' }).click();
    await page.getByRole('button', { name: 'Save settings' }).click();
    await expect(toast(page, 'Finance settings saved')).toBeVisible();

    const billing = await (await browser.newContext()).newPage();
    await signIn(billing, FIN.billing);
    await billing.goto('/finance/invoices/new');
    await expect(billing.getByText(/Invoices need approval before they are issued/)).toBeVisible();
    await expect(billing.getByRole('button', { name: 'Save and issue' })).toHaveCount(0);
    await choose(billing, 'Customer', /^Green Leaf Events/);
    await billing.getByLabel('Line 1 description').fill(`Approval QA ${id}`);
    await billing.getByLabel('Line 1 rate').fill('1000');
    await billing.getByRole('button', { name: 'Save draft' }).click();
    await expect(toast(billing, 'Draft saved')).toBeVisible();
    await billing.context().close();

    // The admin approves and issues it; it gets a number in the new format.
    await page.goto('/finance/invoices');
    await choose(page, 'Show', 'Drafts');
    await row(page, 'Green Leaf Events').getByRole('link').first().click();
    await page.getByRole('button', { name: 'Approve and issue' }).click();
    await expect(toast(page, /Invoice HALL-\d{4}-\d{4} issued/)).toBeVisible();

    // Restore the defaults for other runs.
    await page.goto('/finance/settings?tab=format');
    await page.getByLabel('Prefix').fill('INV');
    await page.getByLabel('Number format').fill('{PREFIX}/{FY}/{SEQ}');
    await page.getByRole('tab', { name: 'Workflow and defaults' }).click();
    await page.getByRole('switch', { name: 'Invoices need approval' }).click();
    await page.getByRole('button', { name: 'Save settings' }).click();
    await expect(toast(page, 'Finance settings saved')).toBeVisible();
  });

  test('FIN-09 admin customises the dashboard cards and role permissions', async ({ page, browser }) => {
    await signIn(page, ACCOUNTS.admin);
    await page.goto('/finance/settings?tab=dashboard');
    await page.getByRole('switch', { name: 'Total expenses' }).click();
    await page.getByRole('button', { name: 'Save settings' }).click();
    await expect(toast(page, 'Finance settings saved')).toBeVisible();
    await page.goto('/finance/dashboard');
    await expect(page.getByLabel('Key figures').getByText('Total revenue', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Key figures').getByText('Total expenses', { exact: true })).toHaveCount(0);
    await page.goto('/finance/settings?tab=dashboard');
    await page.getByRole('switch', { name: 'Total expenses' }).click();
    await page.getByRole('button', { name: 'Save settings' }).click();
    await expect(toast(page, 'Finance settings saved')).toBeVisible();

    await page.goto('/finance/settings?tab=permissions');
    await page.getByRole('checkbox', { name: 'Viewer: Create and edit draft invoices' }).click();
    await expect(toast(page, 'Viewer: allowed')).toBeVisible();
    const viewer = await (await browser.newContext()).newPage();
    await signIn(viewer, FIN.viewer);
    await viewer.goto('/finance/invoices');
    await expect(viewer.getByRole('link', { name: 'New invoice' })).toBeVisible();
    await viewer.context().close();
    await page.getByRole('button', { name: 'Reset to defaults' }).click();
    await expect(toast(page, 'Permissions reset to the defaults')).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Viewer: Create and edit draft invoices' })).not.toBeChecked();
  });

  test('FIN-10 admin can switch the whole finance module off for the society', async ({ page, browser }) => {
    await signIn(page, ACCOUNTS.admin);
    await page.goto('/admin/society-config');
    const sw = page.getByRole('switch', { name: /Finance and accounting/ });
    await sw.click();
    await expect(toast(page, /Disabled for everyone/)).toBeVisible();
    try {
      const acct = await (await browser.newContext()).newPage();
      await signIn(acct, FIN.accountant);
      // Accounting pages explain the module is off and point to maintenance billing, which keeps working.
      await expect(acct.getByText('Accounting is turned off for this society')).toBeVisible();
      await expect(acct.getByRole('link', { name: 'Go to maintenance collections' })).toBeVisible();
      await expect(acct.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Generate bills', exact: true })).toBeVisible();
      await acct.context().close();
    } finally {
      // Always switch it back on so later tests are not affected by a failure here.
      await sw.click();
      await expect(toast(page, /Enabled for everyone/)).toBeVisible();
    }
  });
});

test('A11Y-06 finance screens pass axe (WCAG 2.1 AA)', async ({ page }) => {
  await signIn(page, FIN.accountant);
  for (const path of ['/finance/dashboard', '/finance/invoices', '/finance/invoices/new', '/finance/expenses', '/finance/vouchers', '/finance/accounts', '/finance/reports', '/finance/reports/periodic']) {
    await page.goto(path);
    await page.getByRole('heading', { level: 1 }).first().waitFor();
    await page.waitForTimeout(600);
    await axe(page, path);
  }
});
