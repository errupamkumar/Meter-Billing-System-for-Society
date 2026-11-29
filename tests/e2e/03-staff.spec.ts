import { expect, test } from '@playwright/test';
import { ACCOUNTS, choose, dialog, expectHeading, row, signIn, toast, uid } from './helpers';

const id = uid();
const twoMonthsAgo = (() => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 2);
  return { month: d.toLocaleString('en-US', { month: 'long' }), year: String(d.getFullYear()) };
})();
// Batch and monthly runs use a period in the previous calendar year, which the seed leaves unbilled.
// Bill numbers omit the month (ARG/<FY>/<unit>-<n>), so new bills in an already-billed year can
// collide with another month's number for the same unit (pre-existing defect, QA report D-06).
const lastYear = { month: twoMonthsAgo.month, year: String(Number(twoMonthsAgo.year) - 1) };

test.describe.serial('Staff portal', () => {
  test.beforeEach(async ({ page }) => signIn(page, ACCOUNTS.staff));

  test('STF-01 overview shows reading work and links to flagged readings', async ({ page }) => {
    await expectHeading(page, 'Overview');
    await expect(page.getByText('Readings due')).toBeVisible();
    await expect(page.getByText('Estimate for this period')).toBeVisible();
    await page.getByRole('link', { name: /Flagged readings/ }).click();
    await expect(page).toHaveURL(/flagged=true/);
    await expect(page.getByRole('switch', { name: 'Flagged only' })).toBeChecked();
  });

  test('STF-02 enter a normal reading', async ({ page }) => {
    await page.goto('/staff/enter-reading');
    await expect(page.getByLabel('Current reading (kWh)')).toBeDisabled();
    await choose(page, 'Meter', /AG-EM-A-201/);
    await expect(page.getByText('Previous reading')).toBeVisible();
    await page.getByLabel('Current reading (kWh)').fill('99999.5');
    await page.getByLabel('Notes').fill(`QA ${id}`);
    await page.getByRole('button', { name: 'Save reading' }).click();
    await expect(toast(page, /Reading saved/)).toBeVisible();
    await expect(page.getByLabel('Current reading (kWh)')).toBeDisabled(); // form reset
  });

  test('STF-03 a lower reading asks for confirmation and is flagged', async ({ page }) => {
    await page.goto('/staff/enter-reading');
    await choose(page, 'Meter', /AG-EM-A-201/);
    await page.getByLabel('Current reading (kWh)').fill('1.5');
    await page.getByRole('button', { name: 'Save reading' }).click();
    const confirm = page.getByRole('alertdialog');
    await expect(confirm).toContainText('lower than the last one');
    await confirm.getByRole('button', { name: 'Save anyway' }).click();
    await expect(toast(page, /flagged for review/)).toBeVisible();
  });

  test('STF-04 reading validation', async ({ page }) => {
    await page.goto('/staff/enter-reading');
    await choose(page, 'Meter', /AG-EM-A-101/);
    await page.getByLabel('Current reading (kWh)').fill('12.345');
    await page.getByRole('button', { name: 'Save reading' }).click();
    await expect(page.getByText('Use a number with up to two decimals')).toBeVisible();
  });

  test('STF-05 readings list filters by meter', async ({ page }) => {
    await page.goto('/staff/view-readings');
    await choose(page, 'Meter', /AG-EM-A-201/);
    await expect(page.getByRole('row').filter({ hasText: `QA ${id}` })).toBeVisible();
    await page.getByRole('switch', { name: 'Flagged only' }).click();
    await expect(page.getByRole('row').filter({ hasText: 'Flagged' }).first()).toBeVisible();
  });

  test('STF-06 single unit: check status, open the bill, download PDF', async ({ page }) => {
    await page.goto('/staff/generate-bills');
    await choose(page, 'Complex', 'Ashiana Greens');
    await choose(page, 'Building', 'Tower A');
    await choose(page, 'Unit', /^A-101/);
    await page.getByRole('button', { name: 'Check unit status' }).click();
    const a101 = row(page, 'A-101');
    await expect(a101).toContainText(/Paid|Due/);
    await a101.getByRole('button', { name: /View bill/ }).click();
    const bill = page.getByRole('article', { name: /Bill ARG\// });
    await expect(bill).toContainText('Maintenance bill');
    await expect(bill).toContainText('20AAACA1234F1Z5'); // GSTIN
    await expect(bill).toContainText('Rupees Six Thousand Three Hundred Fifty-Five Only'); // amount in words (v1 printed digits)
    await expect(bill).not.toContainText('ashiana'); // v1 hard-coded logo text
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download PDF' }).click();
    expect((await download).suggestedFilename()).toMatch(/^Bill-ARG-26-27-A-101-\d+\.pdf$/);
  });

  test('STF-07 batch generation for a building and period', async ({ page }) => {
    await page.goto('/staff/generate-bills');
    await choose(page, 'Scope', 'Entire building');
    await choose(page, 'Complex', 'Ashiana Greens');
    await choose(page, 'Building', 'Tower A');
    await choose(page, 'Billing month', lastYear.month);
    await choose(page, 'Billing year', lastYear.year);
    await page.getByRole('button', { name: 'Find units to bill' }).click();
    const a101 = row(page, 'A-101');
    await expect(a101).toContainText(/Not generated|Due/);
    // A retry of this serial group finds the bills the first attempt generated: verify, don't regenerate.
    if ((await a101.textContent())?.includes('Not generated')) {
      await page.getByRole('checkbox', { name: 'Select all units' }).click();
      await page.getByRole('button', { name: /Generate \d+ selected/ }).click();
      await expect(toast(page, /\d+ bills generated/)).toBeVisible({ timeout: 30_000 });
      await expect(toast(page, /failed/)).toHaveCount(0); // the summary reads "N bills generated, M failed" on partial success
      await expect(page.getByRole('article', { name: /Bill ARG\// })).toBeVisible();
    }
    await expect(a101).toContainText('Due');
  });

  test('STF-08 a vacant unit explains why it cannot be billed', async ({ page }) => {
    await page.goto('/staff/generate-bills');
    await choose(page, 'Scope', 'Entire building');
    await choose(page, 'Complex', 'Ashiana Greens');
    await choose(page, 'Building', 'Tower B');
    await page.getByRole('button', { name: 'Find units to bill' }).click();
    await row(page, 'B-102').getByRole('button', { name: 'Generate' }).click();
    await expect(toast(page, 'Bill generation failed for unit B-102')).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: 'Unit B-102' })).toContainText('owner');
  });

  test('STF-09 monthly run excludes units without an owner and reports the result', async ({ page }) => {
    await page.goto('/staff/monthly-bill-generation');
    await choose(page, 'Complex', 'Ashiana Greens');
    // Not last month: regenerating resets existing bills to "Due" even if paid (QA report D-04).
    await choose(page, 'Billing month', lastYear.month);
    await choose(page, 'Billing year', lastYear.year);
    await expect(page.getByText(/excluded because bills are posted to the unit owner/)).toContainText('B-102');
    await expect(page.getByRole('checkbox', { name: /B-102/ })).toBeDisabled();
    await page.getByLabel('Previous total (kWh)').fill('9100');
    await page.getByLabel('Current total (kWh)').fill('9000');
    await expect(page.getByText('Current is below previous')).toBeVisible();
    await page.getByLabel('Current total (kWh)').fill('9420');
    await expect(page.getByText('320 kWh').first()).toBeVisible();
    await page.getByRole('button', { name: 'Generate bills' }).click();
    await expect(toast(page, 'Monthly run finished')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText('Units processed')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Review bills' })).toBeVisible();
  });

  test('STF-10 approve a pending amenity booking (resident names, not IDs)', async ({ page }) => {
    await page.goto('/staff/bookings');
    const pending = row(page, 'Daughter’s birthday');
    await expect(pending).toContainText('Anil Verma · A-101');
    await pending.getByRole('button', { name: 'Approve booking' }).click();
    await expect(toast(page, 'Booking approved')).toBeVisible();
    await expect(row(page, 'Daughter’s birthday')).toHaveCount(0);
  });

  test('STF-11 add an amenity', async ({ page }) => {
    await page.goto('/staff/bookings');
    await page.getByRole('button', { name: 'Add amenity' }).click();
    await page.getByLabel('Name').fill(`QA Squash court ${id}`);
    await page.getByLabel('Fee (₹)').fill('100');
    await dialog(page).getByRole('button', { name: 'Add amenity' }).click();
    await expect(toast(page, `QA Squash court ${id} added`)).toBeVisible();
    await expect(row(page, `QA Squash court ${id}`)).toContainText('Required');
  });

  test('STF-12 broadcast to the whole society', async ({ page }) => {
    await page.goto('/staff/broadcast');
    await page.getByLabel('Title').fill(`QA broadcast ${id}`);
    await page.getByLabel('Message').fill('Generator testing tomorrow at 11:00 for 15 minutes.');
    await page.getByRole('checkbox', { name: /In-app/ }).click(); // uncheck the only channel
    await expect(page.getByText('Pick at least one channel')).toBeVisible();
    await page.getByRole('checkbox', { name: /In-app/ }).click();
    await page.getByRole('button', { name: 'Send broadcast' }).click();
    await expect(toast(page, 'Broadcast sent')).toBeVisible();
  });

  test('STF-13 support: reply and change status; assigning is admin-only', async ({ page }) => {
    await page.goto('/staff/support');
    const t = row(page, 'Kitchen sink leaking');
    await expect(t.getByRole('button', { name: 'Assign' })).toHaveCount(0);
    await t.getByRole('button', { name: 'Open' }).click();
    await page.getByLabel('Reply').fill(`Plumber fixed the trap seal. QA ${id}`);
    await dialog(page).getByRole('button', { name: 'Post reply' }).click();
    await expect(toast(page, 'Comment added')).toBeVisible();
    await expect(dialog(page)).toContainText(`QA ${id}`);
    await dialog(page).getByLabel('Status').click(); // the page also has a "Status" filter
    await page.getByRole('option', { name: 'Resolved' }).click();
    await expect(toast(page, 'Ticket marked resolved')).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Close' }).last().click();
    await expect(row(page, 'Kitchen sink leaking')).toContainText('Resolved');
  });

  test('STF-14 staff can notify a specific resident', async ({ page }) => {
    await page.goto('/staff/notifications');
    await page.getByRole('button', { name: 'New notification' }).click();
    await page.getByLabel('Title').fill(`QA meter access ${id}`);
    await page.getByLabel('Message').fill('Please keep the meter cabinet unlocked on Friday morning.');
    await choose(page, 'Send to', 'A specific resident');
    await choose(page, 'Resident', /Anil Verma/);
    await dialog(page).getByRole('button', { name: 'Send notification' }).click();
    await expect(toast(page, 'Notification sent')).toBeVisible();
  });
});
