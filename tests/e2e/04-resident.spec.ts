import { expect, test } from '@playwright/test';
import { ACCOUNTS, choose, dialog, expectHeading, row, signIn, toast, uid } from './helpers';

const id = uid();
const tomorrowAt = (h: number) => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(h)}:00`;
};

test.describe.serial('Resident portal', () => {
  test.beforeEach(async ({ page }) => signIn(page, ACCOUNTS.resident));

  test('RES-01 overview: unit, current bill, usage chart and recent bills', async ({ page }) => {
    await expectHeading(page, 'Unit A-101');
    await expect(page.getByText('Tower A · Ashiana Greens')).toBeVisible();
    await expect(page.getByText('Current bill')).toBeVisible();
    await expect(page.getByText('Latest meter reading')).toBeVisible();
    await expect(page.getByRole('img', { name: /Usage by month/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Recent bills' })).toBeVisible();
  });

  test('RES-02 bills: open a bill and download it (v1 showed "not implemented")', async ({ page }) => {
    await page.goto('/user/bills');
    const october = row(page, 'ARG/26-27/A-101-0001');
    await expect(october).toBeVisible();
    await october.getByRole('button', { name: /View bill/ }).click();
    await expect(dialog(page).getByRole('article', { name: /Bill ARG\// })).toContainText('Details of this bill');
    const download = page.waitForEvent('download');
    await dialog(page).getByRole('button', { name: 'Download PDF' }).click();
    expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
  });

  test('RES-03 pay: outstanding bill is offered; checkout reports gateway status', async ({ browser }) => {
    // res2's seeded October bill is partially paid, so it is always outstanding.
    const page = await (await browser.newContext()).newPage();
    await signIn(page, ACCOUNTS.resident2);
    await page.goto('/user/payment');
    const pay = page.getByRole('button', { name: /^Pay ₹[\d,]+\.\d{2} online$/ });
    await expect(pay).toBeVisible();
    await pay.click();
    // No Razorpay keys are configured in the demo environment, so the server answers enabled:false.
    await expect(toast(page, 'Online payment is not available')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Recent payments' })).toBeVisible();
    await expect(page.getByText('004512')).toBeVisible(); // seeded cheque number
    await page.context().close();
  });

  test('RES-04 statement shows debits, credits and the running balance (v1 crashed here)', async ({ page }) => {
    await page.goto('/user/ledger');
    await expectHeading(page, 'Account statement');
    await expect(row(page, 'Received Amount from Customer')).toContainText('₹6,355.00');
    await expect(row(page, 'ARG/26-27/A-101-0001')).toBeVisible();
    await expect(page.getByText(/Closing balance/)).toBeVisible();
  });

  test('RES-05 usage history from the unit meter (v1 page was always empty)', async ({ page }) => {
    await page.goto('/user/history');
    await expect(page.getByTitle('Meter serial number')).toHaveText('AG-EM-A-101');
    await expect(page.getByRole('img', { name: /Usage by month/ })).toBeVisible();
    await expect(row(page, '4,587 kWh')).toContainText('205 kWh');
  });

  test('RES-06 amenities: validation, instant booking and cancellation', async ({ page }) => {
    await page.goto('/user/bookings');
    await choose(page, 'Amenity', /^Gym/);
    await expect(page.getByText('Confirmed instantly.')).toBeVisible();
    await page.getByLabel('From').fill(tomorrowAt(8));
    await page.getByLabel('To').fill(tomorrowAt(7));
    await expect(page.getByText('End must be after the start')).toBeVisible();
    await page.getByLabel('To').fill(tomorrowAt(9));
    await page.getByLabel('Notes').fill(`QA ${id}`);
    await page.getByRole('button', { name: 'Request booking' }).click();
    await expect(toast(page, /Booking (confirmed|requested)/)).toBeVisible();
    const booking = row(page, 'Gym').first();
    await expect(booking).toContainText(/Approved|Awaiting approval/);
    await booking.getByRole('button', { name: 'Cancel' }).click();
    await expect(toast(page, 'Booking cancelled')).toBeVisible();
  });

  test('RES-07 community: post and comment (authors no longer shown as raw IDs)', async ({ page }) => {
    await page.goto('/user/community');
    await page.getByRole('button', { name: /# General/ }).click();
    await page.getByLabel(/Post to # General/).fill(`Lost a blue umbrella near Tower A lobby. QA ${id}`);
    await page.getByRole('button', { name: 'Post', exact: true }).click();
    await expect(toast(page, 'Posted')).toBeVisible();
    const post = page.locator('section').filter({ hasText: `QA ${id}` }).first();
    await expect(post).toContainText('You');
    await post.getByRole('button', { name: 'Comments' }).click();
    await post.getByLabel('Write a comment').fill('Found it, handed over to security.');
    await post.getByRole('button', { name: 'Post comment' }).click();
    await expect(post).toContainText('Found it, handed over to security.');
    await expect(page.getByText(/[0-9a-f]{8}-[0-9a-f]{4}-/)).toHaveCount(0);
  });

  test('RES-08 help: raise a request and reply to it', async ({ page }) => {
    await page.goto('/user/support');
    await page.getByRole('button', { name: 'New request' }).click();
    await page.getByLabel('Title').fill('Bad');
    await dialog(page).getByRole('button', { name: 'Submit request' }).click();
    await expect(page.getByText('Title must be at least 5 characters')).toBeVisible();
    await page.getByLabel('Title').fill(`Corridor light flickering QA ${id}`);
    await choose(page, 'Category', 'Electrical');
    await page.getByLabel('Description').fill('The tube light outside A-101 flickers every evening.');
    await dialog(page).getByRole('button', { name: 'Submit request' }).click();
    await expect(toast(page, 'Request submitted')).toBeVisible();
    await page.getByRole('button', { name: `Corridor light flickering QA ${id}` }).click();
    await page.getByLabel('Reply').fill('It is worse after 9pm.');
    await dialog(page).getByRole('button', { name: 'Post reply' }).click();
    await expect(dialog(page)).toContainText('It is worse after 9pm.');
  });

  test('RES-09 notifications: bell preview and inbox mark-all-read', async ({ page }) => {
    await page.getByRole('button', { name: /^Notifications/ }).click();
    await expect(page.getByRole('menu')).toContainText(/Maintenance bills are out|QA notice/);
    await page.getByRole('link', { name: 'View all notifications' }).click();
    await expect(page).toHaveURL('/user/notifications');
    const markAll = page.getByRole('button', { name: 'Mark all as read' });
    if (await markAll.isVisible()) {
      await markAll.click();
      await expect(toast(page, 'All notifications marked as read')).toBeVisible();
    }
    await expect(page.locator('#main').getByText('All caught up')).toBeVisible();
  });
});
