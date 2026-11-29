import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ACCOUNTS, choose, dialog, expectHeading, row, signIn, toast } from './helpers';

/**
 * UX enhancements from the market review (docs/MARKET-RESEARCH.md). Runs on the demo seed:
 * last month's bills are A-101 paid, A-102 part-paid, A-201 paid, B-101 and V-01 due, B-102 vacant.
 */

async function axe(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const blocking = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  expect(blocking.map((v) => `${v.id}: ${v.help} -> ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), label).toEqual([]);
}

test.describe.serial('Collections and payments (admin)', () => {
  test.beforeEach(async ({ page }) => signIn(page, ACCOUNTS.admin));

  test('ENH-01 command palette: Ctrl+K jumps to a page and finds a resident by name', async ({ page }) => {
    await page.keyboard.press('Control+k');
    const box = page.getByRole('combobox', { name: 'Search pages, actions and people' });
    await expect(box).toBeFocused();
    await box.fill('collections');
    await expect(page.getByRole('option').first()).toContainText(/collections/i);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/finance/maintenance/collections');

    await page.getByRole('button', { name: /Search or jump to/ }).click();
    await page.getByRole('combobox').fill('anil');
    await expect(page.getByRole('option', { name: /Anil Verma/ })).toBeVisible();
    await page.keyboard.press('Enter');
    await expectHeading(page, 'Anil Verma');

    await page.keyboard.press('Control+k');
    await page.getByRole('combobox').fill('zzzz');
    await expect(page.getByText(/Nothing matches/)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('combobox')).toHaveCount(0);
  });

  test('ENH-02 collections: rate, outstanding, unpaid-first list, filters and CSV export', async ({ page }) => {
    await page.goto('/finance/maintenance/collections');
    await expectHeading(page, 'Collections');
    await expect(page.getByRole('progressbar', { name: 'Collection rate' })).toBeVisible();
    await expect(row(page, 'A-102')).toContainText('Partially paid');
    await expect(row(page, 'B-102')).toContainText('Not generated');
    await expect(page.getByRole('row').nth(1)).toContainText('A-102'); // unpaid first
    await page.getByRole('button', { name: /^Unpaid/ }).click();
    await expect(row(page, 'A-101')).toHaveCount(0);
    await expect(row(page, 'V-01')).toContainText('Due');
    await page.getByRole('searchbox', { name: 'Search collections' }).fill('Kavita');
    await expect(page.getByRole('row')).toHaveCount(2);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export CSV' }).click();
    expect((await download).suggestedFilename()).toMatch(/^metermaestro-collections-ashiana-greens-\d{4}-\d{2}\.csv$/);
  });

  test('ENH-03 record an office payment with validation; the unit turns Paid', async ({ page }) => {
    await page.goto('/finance/maintenance/collections');
    await row(page, 'B-101').getByRole('button', { name: 'Record payment' }).click();
    const d = dialog(page);
    await expect(d).toContainText('Outstanding');
    const amount = d.getByLabel('Amount received (₹)');
    await expect(amount).not.toHaveValue('');
    const full = await amount.inputValue();
    await choose(page, 'Paid by', 'Cheque');
    await expect(d.getByLabel('Cheque number')).toBeVisible();
    await d.getByLabel('Cheque number').fill('778899');
    await amount.fill('0');
    await d.getByRole('button', { name: 'Record payment' }).click();
    await expect(d.getByText('Amount must be more than zero')).toBeVisible();
    await amount.fill(full);
    await d.getByRole('button', { name: 'Record payment' }).click();
    await expect(toast(page, /Payment of ₹[\d,.]+ recorded for Unit B-101/)).toBeVisible();
    await expect(row(page, 'B-101')).toContainText('Paid');
  });

  test('ENH-04 send a payment reminder; the owner receives it', async ({ page, browser }) => {
    await page.goto('/finance/maintenance/collections');
    await row(page, 'V-01').getByRole('button', { name: 'Actions for V-01' }).click();
    await page.getByRole('menuitem', { name: 'Send reminder' }).click();
    await expect(toast(page, 'Reminder sent to Rahul Mehta')).toBeVisible();

    const owner = await (await browser.newContext()).newPage();
    await signIn(owner, 'res5@soca.com');
    await owner.goto('/user/notifications');
    await expect(owner.locator('#main')).toContainText(/Payment reminder: \w+ \d{4} maintenance/);
    await owner.context().close();
  });

  test('ENH-05 receipts: printable receipt for any recorded payment', async ({ page }) => {
    await page.goto('/finance/maintenance/receipts');
    await row(page, 'Kavita Das').getByRole('button', { name: /Receipt for Kavita Das/ }).click();
    const receipt = page.getByRole('article', { name: /Receipt RCPT-/ });
    await expect(receipt).toContainText('Payment receipt');
    await expect(receipt).toContainText('778899');
    await expect(receipt).toContainText('Cheque');
    const download = page.waitForEvent('download');
    await dialog(page).getByRole('button', { name: 'Download PDF' }).click();
    expect((await download).suggestedFilename()).toMatch(/^RCPT-[0-9A-F]{10}\.pdf$/);
  });
});

test('ENH-06 resident: payment history has receipts', async ({ page }) => {
  await signIn(page, ACCOUNTS.resident2);
  await page.goto('/user/payment');
  await page.getByRole('button', { name: /^Receipt for/ }).first().click();
  await expect(page.getByRole('article', { name: /Receipt RCPT-/ })).toContainText('004512');
});

test('ENH-07 staff reading round: validation, save with Enter, lower reading needs a second confirmation', async ({ page }) => {
  await signIn(page, ACCOUNTS.staff);
  await page.goto('/staff/reading-round');
  await expectHeading(page, 'Reading round');
  await expect(page.getByRole('progressbar', { name: 'Meters read' })).toBeVisible();

  const a101 = page.getByLabel('Reading for AG-EM-A-101');
  await a101.fill('12.345');
  await expect(page.getByText('Use a number with up to two decimals').first()).toBeVisible();
  await a101.fill('');

  const b101 = page.getByLabel('Reading for AG-EM-B-101');
  await b101.fill('999999');
  await expect(page.getByText(/kWh since the last reading/)).toBeVisible();
  await b101.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: /Saved [\d,]+ kWh/ })).toBeVisible();

  const v01 = page.getByLabel('Reading for AG-EM-V-01');
  await v01.fill('1');
  await expect(page.getByText(/Lower than the last reading/)).toBeVisible();
  const item = page.getByRole('listitem').filter({ has: v01 });
  await item.getByRole('button', { name: 'Save', exact: true }).click();
  await item.getByRole('button', { name: 'Save as flagged' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'flagged for review' })).toBeVisible();
  await expect(page.getByText(/1 saved as flagged this round/)).toBeVisible();
});

test('ENH-08 notification channels: a resident turns SMS off and on; in-app stays on', async ({ page }) => {
  await signIn(page, 'res3@soca.com');
  await page.goto('/user/notifications');
  await expect(page.getByRole('switch', { name: 'In the app' })).toBeDisabled();
  const sms = page.getByRole('switch', { name: 'SMS' });
  await expect(sms).toBeChecked();
  await sms.click();
  await expect(toast(page, 'SMS turned off')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('switch', { name: 'SMS' })).not.toBeChecked();
  await page.getByRole('switch', { name: 'SMS' }).click();
  await expect(toast(page, 'SMS turned on')).toBeVisible();
});

test('ENH-09 phones: residents get a bottom tab bar; admins keep the drawer', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await signIn(page, ACCOUNTS.resident);
  const tabs = page.getByRole('navigation', { name: 'Quick' });
  await expect(tabs).toBeVisible();
  await expect(tabs.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
  await tabs.getByRole('link', { name: 'Bills' }).click();
  await expect(page).toHaveURL('/user/bills');
  await tabs.getByRole('button', { name: 'More' }).click();
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Statement' })).toBeVisible();
  await ctx.close();

  const adminCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const admin = await adminCtx.newPage();
  await signIn(admin, ACCOUNTS.admin);
  await expect(admin.getByRole('navigation', { name: 'Quick' })).toHaveCount(0);
  await expect(admin.getByRole('button', { name: 'Open navigation' })).toBeVisible();
  await adminCtx.close();
});

test('A11Y-05 new screens and dialogs pass axe (WCAG 2.1 AA)', async ({ page, browser }) => {
  await signIn(page, ACCOUNTS.admin);
  await page.goto('/admin/collections');
  await expect(row(page, 'A-102')).toBeVisible();
  await axe(page, 'collections');
  await row(page, 'A-102').getByRole('button', { name: 'Record payment' }).click();
  await expect(dialog(page)).toContainText('Outstanding');
  await axe(page, 'record payment dialog');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox', { name: 'Search pages, actions and people' }).waitFor();
  await page.waitForTimeout(400); // let the open animation finish: axe reads mid-fade text as low contrast
  await axe(page, 'command palette');

  const staff = await (await browser.newContext()).newPage();
  await signIn(staff, ACCOUNTS.staff);
  await staff.goto('/staff/reading-round');
  await staff.getByRole('list', { name: 'Meters to read' }).waitFor();
  await axe(staff, 'reading round');
  await staff.context().close();

  const resident = await (await browser.newContext()).newPage();
  await signIn(resident, ACCOUNTS.resident);
  await resident.goto('/user/notifications');
  await resident.getByRole('switch', { name: 'SMS' }).waitFor();
  await axe(resident, 'notifications and channels');
  await resident.context().close();
});
