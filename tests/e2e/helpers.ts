import { expect, type Locator, type Page } from '@playwright/test';

export const PASSWORD = 'password';
export const ACCOUNTS = {
  admin: 'admin@soca.com',
  staff: 'staff@soca.com',
  resident: 'res1@soca.com',
  resident2: 'res2@soca.com',
  adminB: 'admin@socb.com',
  superAdmin: 'super@platform.com',
} as const;

/** Unique suffix so repeated runs never collide. */
export const uid = () => Date.now().toString(36).slice(-5).toUpperCase();

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(/\/(admin|staff|user|finance)\/dashboard/);
}

/** Sonner toast with the given title. */
export function toast(page: Page, text: string | RegExp) {
  return page.locator('[data-sonner-toast]').filter({ hasText: text }).first();
}

/** Pick an option from a Radix select identified by its label. */
export async function choose(page: Page, label: string | RegExp, option: string | RegExp) {
  await page.getByLabel(label, { exact: typeof label === 'string' }).click();
  await page.getByRole('option', { name: option }).click();
}

export function row(page: Page, text: string | RegExp): Locator {
  return page.getByRole('row').filter({ hasText: text });
}

export async function rowAction(page: Page, rowText: string | RegExp, action: string) {
  await row(page, rowText).getByRole('button', { name: /Actions for/ }).click();
  await page.getByRole('menuitem', { name: action }).click();
}

export function dialog(page: Page) {
  return page.getByRole('dialog');
}

export async function expectHeading(page: Page, name: string | RegExp) {
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}
