import { expect, test } from '@playwright/test';
import { ACCOUNTS, expectHeading, signIn } from './helpers';

test.describe('Authentication and portal access', () => {
  test('AUTH-01 rejects a wrong password with a clear message', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(ACCOUNTS.admin);
    await page.getByLabel('Password').fill('wrong-password');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Invalid' })).toHaveText('Invalid email or password.');
    await expect(page).toHaveURL('/login');
  });

  test('AUTH-02 validates the form before calling the server', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByText('Enter a valid email address')).toBeVisible();
    await expect(page.getByText('Enter your password')).toBeVisible();
  });

  for (const [role, email, path, title] of [
    ['admin', ACCOUNTS.admin, '/admin/dashboard', 'Overview'],
    ['staff', ACCOUNTS.staff, '/staff/dashboard', 'Overview'],
    ['resident', ACCOUNTS.resident, '/user/dashboard', 'Unit A-101'],
  ] as const) {
    test(`AUTH-03 ${role} lands on their own portal`, async ({ page }) => {
      await signIn(page, email);
      await expect(page).toHaveURL(path);
      await expectHeading(page, title);
    });
  }

  test('AUTH-04 signed-out users are sent to sign in', async ({ page }) => {
    await page.goto('/admin/units');
    await expect(page).toHaveURL('/login');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  test('AUTH-05 a resident cannot open the admin portal', async ({ page }) => {
    await signIn(page, ACCOUNTS.resident);
    await page.goto('/admin/dashboard');
    await expect(page).toHaveURL('/user/dashboard');
  });

  test('AUTH-06 sign out clears the session', async ({ page }) => {
    await signIn(page, ACCOUNTS.staff);
    await page.getByRole('button', { name: /account menu/ }).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(page).toHaveURL('/login');
    await page.goto('/staff/dashboard');
    await expect(page).toHaveURL('/login');
  });

  test('AUTH-07 the session stores the full identity (v1 stored only the token)', async ({ page }) => {
    await signIn(page, ACCOUNTS.resident);
    const stored = await page.evaluate(() => ({
      userId: localStorage.getItem('userId'),
      name: localStorage.getItem('userName'),
      role: localStorage.getItem('userRole'),
    }));
    expect(stored.userId).toBeTruthy();
    expect(stored.name).toBe('Anil Verma');
    expect(stored.role).toBe('resident');
  });

  test('AUTH-09 the landing page leads to sign in', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('From meter reading to');
    await page.getByRole('banner').getByRole('link', { name: 'Sign in' }).click();
    await expect(page).toHaveURL('/login');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  test('AUTH-10 signed-in visitors get a link to their dashboard from the landing page', async ({ page }) => {
    await signIn(page, ACCOUNTS.staff);
    await page.goto('/');
    await page.getByRole('banner').getByRole('link', { name: 'Open your dashboard' }).click();
    await expect(page).toHaveURL('/staff/dashboard');
    // and /login sends them straight to their portal
    await page.goto('/login');
    await expect(page).toHaveURL('/staff/dashboard');
  });

  test('AUTH-11 the sidebar collapses to icons and remembers it', async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    await signIn(page, ACCOUNTS.admin);
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    await expect(page.getByRole('link', { name: 'Units', exact: true })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main' }).getByText('Units', { exact: true })).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Administration');
  });

  test('AUTH-08 demo account shortcuts fill the form', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Staff\s+staff@soca\.com/ }).click();
    await expect(page.getByLabel('Email')).toHaveValue('staff@soca.com');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL('/staff/dashboard');
  });
});
