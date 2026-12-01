import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ACCOUNTS, dialog, expectHeading, row, signIn, toast, uid } from './helpers';

const id = uid();

test.describe.serial('Platform administration', () => {
  test('PLT-01 super-admin onboards a society whose admin can then sign in', async ({ page }) => {
    await signIn(page, ACCOUNTS.superAdmin);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Societies' }).click();
    await expectHeading(page, 'Societies');
    await expect(row(page, 'Ashiana Greens')).toBeVisible();
    await expect(row(page, 'Palm Meadows')).toBeVisible();

    await page.getByRole('button', { name: 'Onboard society' }).click();
    await page.getByLabel('Society name').fill(`QA Heights ${id}`);
    await page.getByLabel('Company name').fill(`QA Heights Maintenance ${id}`);
    await page.getByLabel('Name', { exact: true }).fill('QA Admin');
    await page.getByLabel('Email').fill(`admin.${id.toLowerCase()}@qaheights.test`);
    await page.getByLabel('Password').fill('secret12');
    await dialog(page).getByRole('button', { name: 'Onboard society' }).click();
    await expect(toast(page, `QA Heights ${id} onboarded`)).toBeVisible();
    await expect(row(page, `QA Heights ${id}`)).toBeVisible();

    const fresh = await (await page.context().browser()!.newContext()).newPage();
    await signIn(fresh, `admin.${id.toLowerCase()}@qaheights.test`, 'secret12');
    await expect(fresh).toHaveURL('/admin/dashboard');
    await fresh.goto('/admin/complexes');
    await expect(row(fresh, `QA Heights ${id}`)).toBeVisible();
    await expect(row(fresh, 'Ashiana Greens')).toHaveCount(0);
    await fresh.context().close();
  });
});

async function axe(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const blocking = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  test.info().annotations.push({ type: 'axe', description: `${label}: ${results.violations.length} violations (${blocking.length} serious/critical)` });
  expect(blocking.map((v) => `${v.id}: ${v.help} -> ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), label).toEqual([]);
}

test.describe('Accessibility (axe-core, WCAG 2.1 AA)', () => {
  test('A11Y-01 sign-in', async ({ page }) => {
    await page.goto('/login');
    await axe(page, 'sign-in');
  });

  test('A11Y-08 landing page, light and dark', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('heading', { level: 1 }).waitFor();
    await axe(page, 'landing (light)');
    await page.getByRole('button', { name: 'Use dark theme' }).click();
    await axe(page, 'landing (dark)');
  });

  test('A11Y-02 admin tables, forms and dialogs', async ({ page }) => {
    await signIn(page, ACCOUNTS.admin);
    for (const path of ['/admin/dashboard', '/admin/units', '/finance/maintenance/charge-heads', '/finance/maintenance/receipts', '/finance/maintenance/bill-format', '/finance/maintenance/unit-charges']) {
      await page.goto(path);
      await page.getByRole('heading', { level: 1 }).waitFor();
      await page.waitForTimeout(400);
      await axe(page, path);
    }
    await page.goto('/finance/maintenance/charge-heads');
    await page.getByRole('button', { name: 'Add charge head' }).click();
    await axe(page, 'charge head dialog');
  });

  test('A11Y-03 staff and resident screens', async ({ page, browser }) => {
    await signIn(page, ACCOUNTS.staff);
    for (const path of ['/staff/enter-reading', '/staff/generate-bills', '/staff/monthly-bill-generation']) {
      await page.goto(path);
      await page.getByRole('heading', { level: 1 }).waitFor();
      await axe(page, path);
    }
    const resident = await (await browser.newContext()).newPage();
    await signIn(resident, ACCOUNTS.resident);
    for (const path of ['/user/dashboard', '/user/bills', '/user/ledger', '/user/bookings']) {
      await resident.goto(path);
      await resident.getByRole('heading', { level: 1 }).waitFor();
      await resident.waitForTimeout(400);
      await axe(resident, path);
    }
    await resident.context().close();
  });

  test('A11Y-04 keyboard: skip link and visible focus', async ({ page }) => {
    await signIn(page, ACCOUNTS.resident);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });
});

test.describe('Responsive layout', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('RSP-01 mobile navigation drawer', async ({ page }) => {
    await signIn(page, ACCOUNTS.resident);
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.getByRole('dialog').getByRole('link', { name: 'Bills' }).click();
    await expect(page).toHaveURL('/user/bills');
    await expectHeading(page, 'Bills');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('RSP-02 tables scroll horizontally instead of breaking the layout', async ({ page }) => {
    await signIn(page, ACCOUNTS.admin);
    await page.goto('/admin/units');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
