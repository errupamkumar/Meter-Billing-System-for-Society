import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { ACCOUNTS, choose, dialog, row, signIn, toast } from './helpers';

/**
 * Recorded product demo (project "demo": video on). Run on a freshly seeded database:
 *   npm run seed:demo && npx playwright test --project=demo
 * The walkthrough video lands in qa/test-results/…/video.webm; scripts/collect-demo.mjs copies it to demo/.
 * The gallery writes full-page screenshots of every screen to demo/screenshots/.
 */

const SHOTS = path.join(process.cwd(), 'demo', 'screenshots');
const PAUSE = 1400;

/** On-screen caption for the recording (removed before gallery screenshots). */
async function say(page: Page, text: string, hold = PAUSE) {
  await page.evaluate((t) => {
    let el = document.getElementById('demo-caption');
    if (!el) {
      el = document.createElement('div');
      el.id = 'demo-caption';
      el.setAttribute('aria-hidden', 'true');
      Object.assign(el.style, {
        position: 'fixed', left: '50%', bottom: '24px', transform: 'translateX(-50%)', zIndex: '9999',
        maxWidth: '760px', padding: '10px 16px', borderRadius: '8px', font: '500 14px/1.45 Geist, system-ui, sans-serif',
        background: 'rgba(17,17,19,0.92)', color: '#fafafa', boxShadow: '0 0 0 1px rgba(255,255,255,0.08)', pointerEvents: 'none',
      });
      document.body.appendChild(el);
    }
    el.textContent = t;
  }, text);
  await page.waitForTimeout(hold);
}

async function go(page: Page, href: string, caption: string) {
  await page.goto(href);
  await page.getByRole('heading', { level: 1 }).first().waitFor();
  await say(page, caption);
}

async function signOut(page: Page) {
  await page.getByRole('button', { name: /account menu/ }).click();
  await page.waitForTimeout(500);
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await page.waitForURL('/');
}

async function signInSlowly(page: Page, email: string, caption: string) {
  await page.goto('/login');
  await say(page, caption);
  await page.getByLabel('Email').pressSequentially(email, { delay: 35 });
  await page.getByLabel('Password').pressSequentially('password', { delay: 35 });
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(/\/(admin|staff|user|finance)\/dashboard/);
  await page.getByRole('heading', { level: 1 }).first().waitFor();
}

test.describe.serial('MeterMaestro demo', () => {
  test('DEMO-01 guided walkthrough (video)', async ({ page }) => {
    // ---------------------------------------------------------------- admin
    await signInSlowly(page, ACCOUNTS.admin, 'MeterMaestro 2.0: one sign-in page for society admins, staff and residents.');
    await say(page, 'Admin overview: society totals and grouped navigation (Property, People, Finance, Engagement, Configuration).', 2200);

    // New in the UX update: command palette, collections, office payments, reminders, receipts.
    await page.keyboard.press('Control+k');
    await say(page, 'New: press Ctrl+K anywhere to jump to a page, run an action or find a resident by name.', 2000);
    await page.getByRole('combobox').pressSequentially('collec', { delay: 80 });
    await page.waitForTimeout(700);
    await page.keyboard.press('Enter');
    await page.getByRole('heading', { level: 1, name: 'Collections' }).waitFor();
    await expect(row(page, 'A-102')).toBeVisible();
    await say(page, 'Collections: the collection rate, what is outstanding, and the unpaid units listed first.', 2600);
    await page.getByRole('button', { name: /^Unpaid/ }).click();
    await say(page, 'One click shows who still owes for the period.');
    await row(page, 'B-101').getByRole('button', { name: 'Record payment' }).click();
    await expect(dialog(page)).toContainText('Outstanding');
    await say(page, 'Record a cash, cheque or bank-transfer payment at the office. The outstanding amount is filled in.', 2200);
    await choose(page, 'Paid by', 'Cheque');
    await dialog(page).getByLabel('Cheque number').pressSequentially('778899', { delay: 60 });
    await dialog(page).getByRole('button', { name: 'Record payment' }).click();
    await expect(toast(page, /recorded for Unit B-101/)).toBeVisible();
    await say(page, 'Recorded. The bill turns Paid and the resident’s statement is credited by the server.', 2200);
    await row(page, 'V-01').getByRole('button', { name: 'Actions for V-01' }).click();
    await page.getByRole('menuitem', { name: 'Send reminder' }).click();
    await expect(toast(page, 'Reminder sent to Rahul Mehta')).toBeVisible();
    await say(page, 'Payment reminders go to the unit owner in the app and on the channels they have turned on.', 2200);
    await go(page, '/admin/transactions', 'Every payment has a printable receipt.');
    await row(page, 'Kavita Das').getByRole('button', { name: /Receipt for Kavita Das/ }).click();
    await page.getByRole('article', { name: /Receipt RCPT-/ }).waitFor();
    await say(page, 'Receipt with company, unit, bill, mode and cheque number. Print it or download the PDF.', 2400);
    await page.keyboard.press('Escape');

    await go(page, '/admin/units', 'Units list each resident and their relationship to the unit.');
    await row(page, 'A-101').getByRole('button', { name: /Actions for/ }).click();
    await page.getByRole('menuitem', { name: 'Manage residents' }).click();
    await say(page, 'Residents are managed in place, and the dialog updates as soon as you add or remove someone.', 2000);
    await dialog(page).getByRole('button', { name: 'Done' }).click();

    await go(page, '/admin/meters', 'Meters show type, unit and last reading. v1 left these columns blank.');
    await go(page, '/admin/readings?flagged=true', 'Readings lower than the previous one are flagged for review. The link opens pre-filtered.');
    await go(page, '/admin/billing', 'Bill items: rates, basis and GST treatment. The taxable flag now saves correctly.');
    await go(page, '/admin/transactions', 'Transactions: server-side search over every recorded payment.');
    await choose(page, 'Mode', 'Cash');
    await say(page, 'Filters run on the server, with pagination.');
    await page.getByRole('button', { name: 'Clear' }).click();

    await go(page, '/admin/settings', 'Billing settings: all six fields round-trip. v1 reset two of them to zero.');
    await go(page, '/admin/society-config', 'Society modules switch features on or off for everyone in the society.');
    await go(page, '/admin/api-integration', 'Integrations: real API keys, Salesforce settings and a link to the OpenAPI reference.');

    await go(page, '/admin/notifications', 'Notifications: send to a person, a building, a complex, a role or everyone.');
    await page.getByRole('button', { name: 'New notification' }).click();
    await page.getByLabel('Title').pressSequentially('Water supply interruption', { delay: 25 });
    await page.getByLabel('Message').fill('Water supply will be off on Saturday from 10:00 to 13:00 for tank cleaning.');
    await choose(page, 'Send to', /^All residents$/);
    await say(page, 'Validation, required fields and errors follow one pattern across every form.');
    await dialog(page).getByRole('button', { name: 'Send notification' }).click();
    await expect(toast(page, 'Notification sent')).toBeVisible();
    await say(page, 'Residents receive it live over server-sent events, with no refresh.');

    await go(page, '/admin/support', 'Support desk: admins assign tickets to staff and track their status.');
    await signOut(page);

    // ---------------------------------------------------------------- staff
    await signInSlowly(page, ACCOUNTS.staff, 'Staff portal: meter readings, billing, bookings and support.');
    await say(page, 'Staff overview: reading work, this period’s estimate and flagged readings.', 1800);

    await go(page, '/staff/reading-round', 'New: the reading round. Meters in route order, building by building, with progress for the month.');
    const b101 = page.getByLabel('Reading for AG-EM-B-101');
    await b101.click();
    await b101.pressSequentially('7120', { delay: 90 });
    await say(page, 'Usage since the last reading shows as you type. Enter saves and moves to the next meter.', 2200);
    await b101.press('Enter');
    await expect(page.getByRole('status').filter({ hasText: /Saved [\d,]+ kWh/ })).toBeVisible();
    const v01 = page.getByLabel('Reading for AG-EM-V-01');
    await v01.pressSequentially('12', { delay: 90 });
    await say(page, 'A reading lower than the last one is called out before it is saved, and needs a second confirmation.', 2600);
    await v01.fill('');

    await go(page, '/staff/enter-reading', 'Enter a reading: pick the meter and the previous reading appears for comparison.');
    await choose(page, 'Meter', /AG-EM-A-201/);
    await page.getByText('Previous reading', { exact: true }).waitFor();
    await page.waitForTimeout(600); // let the select hand focus back before typing
    await page.getByLabel('Current reading (kWh)').click();
    await page.getByLabel('Current reading (kWh)').pressSequentially('6342.5', { delay: 60 });
    await expect(page.getByLabel('Current reading (kWh)')).toHaveValue('6342.5');
    await page.getByLabel('Notes').fill('Monthly reading');
    await say(page, 'Readings lower than the last one ask for confirmation and are flagged for review.');
    await page.getByRole('button', { name: 'Save reading' }).click();
    await expect(toast(page, /Reading saved/)).toBeVisible();
    await say(page, 'Saved.');

    await go(page, '/staff/generate-bills', 'Generate bills for one unit, a building or a whole complex.');
    await choose(page, 'Complex', 'Ashiana Greens');
    await choose(page, 'Building', 'Tower A');
    await choose(page, 'Unit', /^A-101/);
    await page.getByRole('button', { name: 'Check unit status' }).click();
    await row(page, 'A-101').getByRole('button', { name: /View bill/ }).click();
    const bill = page.getByRole('article', { name: /Bill ARG\// });
    await bill.waitFor();
    await bill.scrollIntoViewIfNeeded();
    await say(page, 'The bill shows the company GSTIN, line items, tax and the amount in words, and it prints and exports to PDF.', 2600);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download PDF' }).click();
    await download;
    await say(page, 'PDF downloaded. v1 hard-coded the society name on every bill.');

    await go(page, '/staff/monthly-bill-generation', 'Monthly run: enter the complex meter totals and bill every eligible unit in one go.');
    await choose(page, 'Complex', 'Ashiana Greens');
    await say(page, 'Units without an owner are excluded up front and the page says why, instead of failing halfway through.', 2400);

    await go(page, '/staff/bookings', 'Bookings: approve or reject amenity requests. Residents are shown by name and unit, not by ID.');
    await row(page, 'Daughter’s birthday').getByRole('button', { name: 'Approve booking' }).click();
    await expect(toast(page, 'Booking approved')).toBeVisible();
    await say(page, 'Approved. The resident is notified.');
    await signOut(page);

    // ---------------------------------------------------------------- resident
    await signInSlowly(page, ACCOUNTS.resident, 'Resident portal: bills, payments, usage, amenities and community.');
    await say(page, 'Resident overview: current bill, latest reading, a usage chart with one accent colour, and recent bills.', 2400);

    await go(page, '/user/bills', 'My bills: open any bill and download it. v1 showed “not implemented”.');
    await row(page, 'ARG/26-27/A-101-0001').getByRole('button', { name: /View bill/ }).click();
    await say(page, 'The same bill document is used in every portal.', 1800);
    await page.keyboard.press('Escape');

    await go(page, '/user/ledger', 'Account statement: debits, credits and a running balance. This page crashed in v1.');
    await go(page, '/user/history', 'Usage history from the unit meter, month by month.');
    await go(page, '/user/payment', 'Pay online with Razorpay when the society has enabled the gateway. Every past payment has a receipt.');
    await go(page, '/user/bookings', 'Book an amenity. Free ones are confirmed instantly, the rest wait for approval.');
    await go(page, '/user/community', 'Community channels for the whole society.');
    await go(page, '/user/support', 'Raise a help request and follow the replies from staff.');

    await page.getByRole('button', { name: /^Notifications/ }).click();
    await say(page, 'The notification bell shows the admin’s notice from a moment ago.', 2000);
    await page.keyboard.press('Escape');
    await go(page, '/user/notifications', 'New: residents choose how they are notified: app, push, email, SMS or WhatsApp.');

    await page.getByRole('button', { name: /account menu/ }).click();
    await page.getByRole('menuitem', { name: /Dark theme/ }).click();
    await say(page, 'Dark theme: the same graphite neutrals and the same single teal accent.', 2200);
    await page.getByRole('button', { name: /account menu/ }).click();
    await page.getByRole('menuitem', { name: /Light theme/ }).click();
    await signOut(page);

    // ---------------------------------------------------------------- finance and accounting
    await signInSlowly(page, 'accountant@soca.com', 'New: the finance portal, for the accountant, billing users and read-only viewers.');
    await say(page, 'Finance dashboard: revenue, expenses, net result, dues and cash, each compared with the previous period.', 2600);
    await page.getByRole('button', { name: 'Year', exact: true }).click();
    await say(page, 'Switch between a day, a month and the financial year. The cards and the trend follow.', 2200);
    await page.getByRole('button', { name: 'Month', exact: true }).click();

    await go(page, '/finance/invoices/new', 'Invoice entry is as simple as a Tally sales voucher: customer, items, and GST adds up as you type.');
    await page.getByLabel('Customer', { exact: true }).click();
    await page.getByRole('option', { name: /^Sharma Caterers/ }).click();
    await page.waitForTimeout(500);
    await page.getByLabel('Line 1 description').click();
    await page.getByLabel('Line 1 description').pressSequentially('Community hall hire', { delay: 40 });
    await page.getByLabel('Line 1 rate').fill('');
    await page.getByLabel('Line 1 rate').pressSequentially('5000', { delay: 80 });
    await say(page, 'Enter in the GST box adds a line. Ctrl+S saves a draft, Ctrl+Enter issues.', 2000);
    await page.getByRole('button', { name: 'Save and issue' }).click();
    await expect(toast(page, /Invoice INV\/.* issued/)).toBeVisible();
    await page.getByRole('article', { name: /Invoice INV\// }).waitFor();
    await say(page, 'Issued: numbered in the configured format, with the society GSTIN, and posted to the books as a sales voucher.', 2600);

    await go(page, '/finance/expenses', 'Expenses: paid now from cash or bank, or recorded as a vendor bill to pay later.');
    await go(page, '/finance/vouchers', 'Every entry in the books is a voucher. Journals cannot be posted until debits equal credits.');
    await go(page, '/finance/reports?tab=profit-and-loss', 'Profit and loss, generated from the books, compared with the previous period.');
    await page.getByRole('tab', { name: 'Balance sheet' }).click();
    await say(page, 'Balance sheet: assets, liabilities and capital, checked to balance.', 2200);
    await page.getByRole('tab', { name: 'Cash flow' }).click();
    await say(page, 'Cash flow: operating, investing and financing movements, from opening to closing cash.', 2200);
    await go(page, '/finance/reports/periodic', 'Daily, monthly and yearly reports, with CSV export for the auditor.');
    await signOut(page);

    await signInSlowly(page, ACCOUNTS.admin, 'Admins configure finance for the society.');
    await go(page, '/finance/settings?tab=format', 'Invoice format, numbering, terms and bank details, with a live preview.');
    await page.getByRole('tab', { name: 'Roles and permissions' }).click();
    await say(page, 'Roles and permissions: what accountants, billing users, viewers and staff may do.', 2400);
    await signOut(page);

    // ---------------------------------------------------------------- platform
    await signInSlowly(page, ACCOUNTS.superAdmin, 'Platform super admin: onboard a new society with its company and first admin.');
    await go(page, '/admin/societies', 'Every society’s data is isolated by tenant. Each admin sees only their own society.');
    await say(page, 'End of the walkthrough. Every screen is in demo/screenshots.', 2000);
  });

  test('DEMO-02 screen gallery (full-page screenshots)', async ({ page, browser }) => {
    fs.mkdirSync(SHOTS, { recursive: true });
    let n = 0;
    const shot = async (p: Page, name: string, href?: string) => {
      if (href) {
        await p.goto(href);
        await p.getByRole('heading', { level: 1 }).first().waitFor();
      }
      await p.waitForTimeout(700); // charts and lazy queries settle
      n += 1;
      // Phone shots are screen-sized: a full-page capture would paint the fixed tab bar mid-page.
      const phone = (p.viewportSize()?.width ?? 1440) < 640;
      await p.screenshot({ path: path.join(SHOTS, `${String(n).padStart(2, '0')}-${name}.png`), fullPage: !phone });
    };

    await page.goto('/login');
    await page.getByLabel('Email').waitFor();
    await shot(page, 'sign-in');

    await signIn(page, ACCOUNTS.admin);
    const admin: [string, string][] = [
      ['admin-overview', '/admin/dashboard'], ['admin-companies', '/admin/companies'], ['admin-complexes', '/admin/complexes'],
      ['admin-buildings', '/admin/buildings'], ['admin-units', '/admin/units'], ['admin-users', '/admin/users'],
      ['admin-residents', '/admin/residents'], ['admin-meters', '/admin/meters'], ['admin-readings', '/admin/readings'],
      ['admin-bill-items', '/admin/billing'], ['admin-transactions', '/admin/transactions'], ['admin-notifications', '/admin/notifications'],
      ['admin-support', '/admin/support'], ['admin-settings', '/admin/settings'], ['admin-society-modules', '/admin/society-config'],
      ['admin-integrations', '/admin/api-integration'],
      ['admin-collections', '/admin/collections'],
    ];
    for (const [name, href] of admin) await shot(page, name, href);
    await page.goto('/admin/residents');
    await page.getByRole('link', { name: 'Anil Verma' }).click();
    await page.getByRole('heading', { level: 1, name: 'Anil Verma' }).waitFor();
    await shot(page, 'admin-resident-detail');
    await page.goto('/admin/units');
    await row(page, 'A-101').getByRole('button', { name: /Actions for/ }).click();
    await page.getByRole('menuitem', { name: 'Manage residents' }).click();
    await dialog(page).waitFor();
    await shot(page, 'admin-units-residents-dialog');
    await page.goto('/admin/collections');
    await row(page, 'A-102').getByRole('button', { name: 'Record payment' }).click();
    await expect(dialog(page)).toContainText('Outstanding');
    await shot(page, 'admin-record-payment');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox').fill('a');
    await shot(page, 'admin-command-palette');
    await page.keyboard.press('Escape');
    await page.goto('/admin/transactions');
    await page.getByRole('button', { name: /^Receipt for/ }).first().click();
    await page.getByRole('article', { name: /Receipt RCPT-/ }).waitFor();
    await shot(page, 'admin-receipt');

    const staff = await (await browser.newContext()).newPage();
    await signIn(staff, ACCOUNTS.staff);
    const staffPages: [string, string][] = [
      ['staff-overview', '/staff/dashboard'], ['staff-reading-round', '/staff/reading-round'], ['staff-collections', '/staff/collections'],
      ['staff-enter-reading', '/staff/enter-reading'], ['staff-readings', '/staff/view-readings'],
      ['staff-generate-bills', '/staff/generate-bills'], ['staff-monthly-run', '/staff/monthly-bill-generation'], ['staff-bookings', '/staff/bookings'],
      ['staff-support', '/staff/support'], ['staff-broadcast', '/staff/broadcast'], ['staff-notifications', '/staff/notifications'],
    ];
    for (const [name, href] of staffPages) await shot(staff, name, href);
    await staff.goto('/staff/generate-bills');
    await choose(staff, 'Complex', 'Ashiana Greens');
    await choose(staff, 'Building', 'Tower A');
    await choose(staff, 'Unit', /^A-101/);
    await staff.getByRole('button', { name: 'Check unit status' }).click();
    await row(staff, 'A-101').getByRole('button', { name: /View bill/ }).click();
    await staff.getByRole('article', { name: /Bill ARG\// }).waitFor();
    await shot(staff, 'staff-bill-document');
    await staff.context().close();

    const resident = await (await browser.newContext()).newPage();
    await signIn(resident, ACCOUNTS.resident);
    const residentPages: [string, string][] = [
      ['resident-overview', '/user/dashboard'], ['resident-bills', '/user/bills'], ['resident-payment', '/user/payment'],
      ['resident-statement', '/user/ledger'], ['resident-usage', '/user/history'], ['resident-bookings', '/user/bookings'],
      ['resident-community', '/user/community'], ['resident-help', '/user/support'], ['resident-notifications', '/user/notifications'],
    ];
    for (const [name, href] of residentPages) await shot(resident, name, href);
    // Dark theme, same screens.
    await resident.evaluate(() => localStorage.setItem('mm-theme', 'dark'));
    await shot(resident, 'resident-overview-dark', '/user/dashboard');
    await shot(resident, 'resident-statement-dark', '/user/ledger');
    await resident.evaluate(() => localStorage.setItem('mm-theme', 'light'));
    await resident.context().close();

    const mobile = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
    await signIn(mobile, ACCOUNTS.resident);
    await shot(mobile, 'mobile-resident-overview', '/user/dashboard');
    await mobile.getByRole('button', { name: 'Open navigation' }).click();
    await mobile.getByRole('dialog').waitFor();
    await shot(mobile, 'mobile-navigation');
    await mobile.context().close();

    const mobileStaff = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
    await signIn(mobileStaff, ACCOUNTS.staff);
    await shot(mobileStaff, 'mobile-staff-reading-round', '/staff/reading-round');
    await mobileStaff.context().close();

    const finance = await (await browser.newContext()).newPage();
    await signIn(finance, 'accountant@soca.com');
    const financePages: [string, string][] = [
      ['finance-dashboard', '/finance/dashboard'], ['finance-invoices', '/finance/invoices'], ['finance-invoice-entry', '/finance/invoices/new'],
      ['finance-expenses', '/finance/expenses'], ['finance-parties', '/finance/parties'], ['finance-receivables', '/finance/receivables'],
      ['finance-payables', '/finance/payables'], ['finance-vouchers', '/finance/vouchers'], ['finance-chart-of-accounts', '/finance/accounts'],
      ['finance-ledger', '/finance/ledger'], ['finance-profit-and-loss', '/finance/reports?tab=profit-and-loss'],
      ['finance-balance-sheet', '/finance/reports?tab=balance-sheet'], ['finance-cash-flow', '/finance/reports?tab=cash-flow'],
      ['finance-trial-balance', '/finance/reports?tab=trial-balance'], ['finance-periodic', '/finance/reports/periodic'],
      ['finance-expense-report', '/finance/reports/expenses'], ['finance-invoice-report', '/finance/reports/invoices'],
    ];
    for (const [name, href] of financePages) await shot(finance, name, href);
    await finance.goto('/finance/invoices');
    await finance.getByRole('link', { name: /INV\// }).first().click();
    await finance.getByRole('article', { name: /Invoice INV\// }).waitFor();
    await shot(finance, 'finance-invoice');
    await finance.context().close();

    const financeAdmin = await (await browser.newContext()).newPage();
    await signIn(financeAdmin, ACCOUNTS.admin);
    for (const tab of ['general', 'format', 'dashboard', 'permissions']) await shot(financeAdmin, `finance-settings-${tab}`, `/finance/settings?tab=${tab}`);
    await financeAdmin.context().close();

    const platform = await (await browser.newContext()).newPage();
    await signIn(platform, ACCOUNTS.superAdmin);
    await shot(platform, 'platform-societies', '/admin/societies');
    await platform.context().close();
  });
});
