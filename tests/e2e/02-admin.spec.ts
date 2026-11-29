import { expect, test } from '@playwright/test';
import { ACCOUNTS, choose, dialog, expectHeading, row, rowAction, signIn, toast, uid } from './helpers';

const id = uid();

test.describe.serial('Admin portal', () => {
  test.beforeEach(async ({ page }) => signIn(page, ACCOUNTS.admin));

  test('ADM-01 overview shows society totals and grouped navigation', async ({ page }) => {
    await expectHeading(page, 'Overview');
    for (const label of ['User accounts', 'Housing complexes', 'Buildings', 'Units']) {
      await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
    }
    const nav = page.getByRole('navigation', { name: 'Main' });
    for (const group of ['Property', 'People', 'Finance', 'Engagement', 'Configuration']) await expect(nav.getByText(group, { exact: true })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Societies' })).toHaveCount(0); // super-admin only
  });

  test('ADM-02 companies: create, edit and delete', async ({ page }) => {
    await page.goto('/admin/companies');
    await page.getByRole('button', { name: 'Add company' }).click();
    await page.getByLabel('Company name').fill(`QA Facilities ${id}`);
    await page.getByLabel('GSTIN').fill('20AAACQ1234F1Z5');
    await dialog(page).getByRole('button', { name: 'Add company' }).click();
    await expect(toast(page, 'Company created')).toBeVisible();
    await expect(row(page, `QA Facilities ${id}`)).toBeVisible();

    await rowAction(page, `QA Facilities ${id}`, 'Edit details');
    await page.getByLabel('Registered address').fill('Plot 7, Bistupur, Jamshedpur');
    await dialog(page).getByRole('button', { name: 'Save changes' }).click();
    await expect(toast(page, 'Company updated')).toBeVisible();
    await expect(row(page, 'Plot 7, Bistupur')).toBeVisible();

    await rowAction(page, `QA Facilities ${id}`, 'Delete company');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete company' }).click();
    await expect(toast(page, 'Company deleted')).toBeVisible();
    await expect(row(page, `QA Facilities ${id}`)).toHaveCount(0);
  });

  test('ADM-03 complexes list and validation', async ({ page }) => {
    await page.goto('/admin/complexes');
    await expect(row(page, 'Ashiana Greens')).toBeVisible();
    await page.getByRole('button', { name: 'Add complex' }).click();
    await dialog(page).getByRole('button', { name: 'Add complex' }).click();
    await expect(page.getByText('Complex name must be at least 3 characters')).toBeVisible();
    await expect(page.getByText('Select the company')).toBeVisible();
  });

  test('ADM-04 buildings: create with type and capacity, then delete', async ({ page }) => {
    await page.goto('/admin/buildings');
    await page.getByRole('button', { name: 'Add building' }).click();
    await page.getByLabel('Building name').fill(`QA Block ${id}`);
    await choose(page, 'Housing complex', 'Ashiana Greens');
    await choose(page, 'Building type', 'Flats');
    await page.getByLabel('Meter capacity (W)').fill('1200');
    await dialog(page).getByRole('button', { name: 'Add building' }).click();
    await expect(toast(page, 'Building created')).toBeVisible();
    await expect(row(page, `QA Block ${id}`)).toContainText('1,200 W');
    await rowAction(page, `QA Block ${id}`, 'Delete building');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete building' }).click();
    await expect(toast(page, 'Building deleted')).toBeVisible();
  });

  test('ADM-05 user accounts: create a resident, filter by role, edit', async ({ page }) => {
    await page.goto('/admin/users');
    await page.getByRole('button', { name: 'Add account' }).click();
    await page.getByLabel('Full name').fill(`QA Resident ${id}`);
    await page.getByLabel('Email').fill(`qa.${id.toLowerCase()}@soca.test`);
    await page.getByLabel('Initial password').fill('123'); // too short
    await choose(page, 'Role', 'Resident');
    await dialog(page).getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('Password must be at least 6 characters')).toBeVisible();
    await page.getByLabel('Initial password').fill('secret12');
    await dialog(page).getByRole('button', { name: 'Create account' }).click();
    await expect(toast(page, `Account created for QA Resident ${id}`)).toBeVisible();

    await choose(page, 'Filter by role', 'Staff');
    await expect(row(page, `QA Resident ${id}`)).toHaveCount(0);
    await choose(page, 'Filter by role', 'Resident');
    await expect(row(page, `QA Resident ${id}`)).toBeVisible();

    await rowAction(page, `QA Resident ${id}`, 'Edit account');
    await expect(page.getByLabel('Initial password')).toHaveCount(0); // never asked when editing
    await page.getByLabel('Phone').fill('+919876509999');
    await dialog(page).getByRole('button', { name: 'Save changes' }).click();
    await expect(toast(page, 'Account updated')).toBeVisible();
    await expect(row(page, `QA Resident ${id}`)).toContainText('+919876509999');
  });

  test('ADM-06 units: create, assign and remove a resident (dialog updates live)', async ({ page }) => {
    await page.goto('/admin/units');
    await page.getByRole('button', { name: 'Add unit' }).click();
    await page.getByLabel('Unit number').fill(`QA-${id}`);
    await choose(page, 'Building', /Tower A/);
    await page.getByLabel('Area (sq.ft.)').fill('abc');
    await dialog(page).getByRole('button', { name: 'Add unit' }).click();
    await expect(page.getByText('Area must be a positive number')).toBeVisible();
    await page.getByLabel('Area (sq.ft.)').fill('999.50');
    await dialog(page).getByRole('button', { name: 'Add unit' }).click();
    await expect(toast(page, 'Unit created')).toBeVisible();
    await expect(row(page, `QA-${id}`)).toContainText('Vacant');

    await rowAction(page, `QA-${id}`, 'Manage residents');
    await choose(page, 'Resident account', new RegExp(`QA Resident ${id}`));
    await choose(page, 'Relationship to unit', 'Owner');
    await dialog(page).getByRole('button', { name: 'Add to unit' }).click();
    await expect(toast(page, `Resident added to unit QA-${id}`)).toBeVisible();
    await expect(dialog(page).getByRole('listitem').filter({ hasText: `QA Resident ${id}` })).toBeVisible();
    await dialog(page).getByRole('button', { name: `Remove QA Resident ${id}` }).click();
    await expect(toast(page, `Resident removed from unit QA-${id}`)).toBeVisible();
    await expect(dialog(page).getByText('Nobody is assigned to this unit yet.')).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Done' }).click();
  });

  test('ADM-07 meters: columns are populated (v1 left type and date blank) and CRUD works', async ({ page }) => {
    await page.goto('/admin/meters');
    const a101 = row(page, 'AG-EM-A-101');
    await expect(a101).toContainText('Unit meter');
    await expect(a101).toContainText('Unit A-101');
    await expect(a101).toContainText(/\d{1,2} \w{3} \d{4}/); // read-on date

    await page.getByRole('button', { name: 'Add meter' }).click();
    await page.getByLabel('Meter ID (serial number)').fill(`QA-MTR-${id}`);
    await page.getByLabel('Location').fill(`QA unit ${id} meter`);
    await choose(page, 'Meter type', 'Unit meter');
    await dialog(page).getByRole('button', { name: 'Add meter' }).click();
    await expect(page.getByText('Select the unit this meter serves')).toBeVisible();
    await choose(page, 'Unit', new RegExp(`^QA-${id}`));
    await dialog(page).getByRole('button', { name: 'Add meter' }).click();
    await expect(toast(page, 'Meter added')).toBeVisible();

    await rowAction(page, `QA-MTR-${id}`, 'Edit details');
    await expect(page.getByLabel('Meter ID (serial number)')).toBeDisabled();
    await page.getByLabel('Location').fill(`QA unit ${id} main meter`);
    await dialog(page).getByRole('button', { name: 'Save changes' }).click();
    await expect(toast(page, 'Meter updated')).toBeVisible();
    await rowAction(page, `QA-MTR-${id}`, 'Delete meter');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete meter' }).click();
    await expect(toast(page, 'Meter deleted')).toBeVisible();
  });

  test('ADM-08 unit clean-up after meter removal', async ({ page }) => {
    await page.goto('/admin/units');
    await rowAction(page, `QA-${id}`, 'Delete unit');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete unit' }).click();
    await expect(toast(page, 'Unit deleted')).toBeVisible();
  });

  test('ADM-09 residents directory and detail page', async ({ page }) => {
    await page.goto('/admin/residents');
    await page.getByRole('searchbox', { name: 'Search' }).fill('Anil');
    await expect(page.getByRole('row')).toHaveCount(2); // header + 1
    await page.getByRole('link', { name: 'Anil Verma' }).click();
    await expectHeading(page, 'Anil Verma');
    await expect(page.getByText('A-101')).toBeVisible();
    await expect(page.getByText('Ashiana Maintenance Services Pvt Ltd')).toBeVisible();
  });

  test('ADM-10 readings opens filtered from ?flagged=true (v1 ignored it)', async ({ page }) => {
    await page.goto('/admin/readings?flagged=true');
    await expect(page.getByRole('switch', { name: 'Flagged only' })).toBeChecked();
    await expect(page.getByRole('row').filter({ hasText: 'Flagged' }).first()).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: 'Normal' })).toHaveCount(0);
  });

  test('ADM-11 charge heads: taxable flag round-trips (v1 sent a field the API ignored)', async ({ page }) => {
    await page.goto('/admin/billing'); // old address redirects to the finance portal
    await expect(page).toHaveURL('/finance/maintenance/charge-heads');
    await page.getByRole('button', { name: 'Add charge head' }).click();
    await page.getByLabel('Name on the bill').fill(`QA lift fund ${id}`);
    await choose(page, 'Calculation basis', 'Fixed amount');
    await page.getByLabel('Rate (₹)').fill('150');
    await choose(page, 'Per', 'fixed');
    await expect(page.getByRole('switch', { name: 'GST applies' })).toBeChecked();
    await page.getByLabel('Valid until').fill('2020-01-01');
    await dialog(page).getByRole('button', { name: 'Add charge head' }).click();
    await expect(page.getByText('Valid-until cannot be before valid-from')).toBeVisible();
    await page.getByLabel('Valid until').fill('');
    await dialog(page).getByRole('button', { name: 'Add charge head' }).click();
    await expect(toast(page, 'Charge head added')).toBeVisible();
    await page.reload();
    const item = row(page, `QA lift fund ${id}`);
    await expect(item).toContainText('Taxable');
    await expect(item).toContainText('Active');

    await rowAction(page, `QA lift fund ${id}`, 'Edit charge head');
    await page.getByRole('switch', { name: 'GST applies' }).click();
    await dialog(page).getByRole('button', { name: 'Save changes' }).click();
    await expect(toast(page, 'Charge head updated')).toBeVisible();
    await expect(row(page, `QA lift fund ${id}`)).toContainText('Exempt');

    await rowAction(page, `QA lift fund ${id}`, 'Delete charge head');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete charge head' }).click();
    await expect(toast(page, 'Charge head deleted')).toBeVisible();
  });

  test('ADM-12 maintenance receipts: real search with filters (the v1 endpoint did not exist)', async ({ page }) => {
    await page.goto('/finance/maintenance/receipts');
    await expect(row(page, 'Anil Verma')).toBeVisible();
    await expect(page.getByRole('row')).toHaveCount(4); // header + 3 seeded payments
    await choose(page, 'Mode', 'Cash');
    await expect(page.getByRole('row')).toHaveCount(2);
    await expect(row(page, 'Suresh Iyer')).toContainText('Paid at office counter');
    await page.getByRole('button', { name: 'Clear' }).click();
    await choose(page, 'Resident', 'Priya Nair');
    await expect(row(page, 'Priya Nair')).toContainText('Cheque');
  });

  test('ADM-13 notifications: compose to all residents', async ({ page }) => {
    await page.goto('/admin/notifications');
    await page.getByRole('button', { name: 'New notification' }).click();
    await page.getByLabel('Title').fill(`QA notice ${id}`);
    await page.getByLabel('Message').fill('Parking lot repainting this Sunday, please move cars by 9am.');
    await choose(page, 'Send to', /^All residents$/);
    await dialog(page).getByRole('button', { name: 'Send notification' }).click();
    await expect(toast(page, 'Notification sent')).toBeVisible();
  });

  test('ADM-14 billing settings save all six fields (v1 reset two of them to 0)', async ({ page }) => {
    await page.goto('/admin/settings'); // old address redirects to Bill format and rules
    await expect(page).toHaveURL('/finance/maintenance/bill-format');
    await expect(page.getByLabel('Days to pay')).toHaveValue('15');
    await page.getByLabel('Late fee (%)').fill('2.5');
    await page.getByRole('button', { name: 'Save settings' }).click();
    await expect(toast(page, 'Billing settings saved')).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Late fee (%)')).toHaveValue('2.5');
    await expect(page.getByLabel('Days to pay')).toHaveValue('15');
    await expect(page.getByLabel('Reminder (days before due)')).toHaveValue('3');
    await page.getByLabel('Late fee (%)').fill('2');
    await page.getByRole('button', { name: 'Save settings' }).click();
    await expect(toast(page, 'Billing settings saved')).toBeVisible();
  });

  test('ADM-15 integrations: real API key lifecycle (v1 used a browser-only mock)', async ({ page }) => {
    await page.goto('/admin/api-integration');
    await page.getByLabel('New key name').fill(`QA export ${id}`);
    await page.getByRole('button', { name: 'Create key' }).click();
    await expect(toast(page, 'API key created')).toBeVisible();
    await expect(page.getByText('Your new API key')).toBeVisible();
    await expect(page.locator('code').first()).not.toBeEmpty();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(row(page, `QA export ${id}`)).toContainText('Active');
    await row(page, `QA export ${id}`).getByRole('button', { name: 'Revoke' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Revoke key' }).click();
    await expect(toast(page, 'API key revoked')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open API reference' })).toHaveAttribute('href', /swagger-ui\.html$/);
  });

  test('ADM-16 integrations: Salesforce form uses the backend field names', async ({ page }) => {
    await page.goto('/admin/api-integration');
    await page.getByRole('button', { name: /^(Connect|Configure)$/ }).click();
    await dialog(page).getByRole('button', { name: 'Save connection' }).click();
    await expect(page.getByText('Client ID (consumer key) is required')).toBeVisible();
    await page.getByLabel('Client ID (consumer key)').fill('3MVG9QA-test-client');
    await page.getByLabel('Client secret (consumer secret)').fill('qa-secret-value');
    await page.getByLabel('Instance URL').fill('not a url');
    await dialog(page).getByRole('button', { name: 'Save connection' }).click();
    await expect(page.getByText(/Enter the instance URL/)).toBeVisible();
    await page.getByLabel('Instance URL').fill('https://qa-example.my.salesforce.com');
    await dialog(page).getByRole('button', { name: 'Save connection' }).click();
    await expect(toast(page, 'Salesforce settings saved')).toBeVisible();
    await expect(page.getByText('Disabled', { exact: true })).toBeVisible();
  });

  test('ADM-17 support desk: admins can assign tickets', async ({ page }) => {
    await page.goto('/admin/support');
    const t = row(page, 'Clarification on electricity charges');
    await expect(t).toContainText('Unassigned');
    await t.getByRole('button', { name: 'Assign' }).click();
    await choose(page, 'Staff member', /Manoj Kumar/);
    await dialog(page).getByRole('button', { name: 'Assign' }).click();
    await expect(toast(page, 'Assigned to Manoj Kumar')).toBeVisible();
    await expect(row(page, 'Clarification on electricity charges')).toContainText('Manoj Kumar');
  });

  test('ADM-18 society modules: disabling one hides it for residents, re-enabling restores it', async ({ page, browser }) => {
    await page.goto('/admin/society-config');
    const community = page.getByRole('switch', { name: 'Community channels' });
    await expect(community).toBeChecked();
    await community.click();
    await expect(toast(page, /Disabled for everyone/)).toBeVisible();

    const resident = await (await browser.newContext()).newPage();
    await signIn(resident, ACCOUNTS.resident);
    await expect(resident.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Community' })).toHaveCount(0);

    await community.click();
    await expect(toast(page, /Enabled for everyone/)).toBeVisible();
    await resident.reload();
    await expect(resident.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Community' })).toBeVisible();
    await resident.context().close();
  });

  test('ADM-19 tenant isolation: society B admin sees none of society A', async ({ browser }) => {
    const page = await (await browser.newContext()).newPage();
    await signIn(page, ACCOUNTS.adminB);
    await page.goto('/admin/units');
    await expect(row(page, 'PC-11')).toBeVisible();
    await expect(row(page, 'A-101')).toHaveCount(0);
    await page.goto('/finance/maintenance/receipts');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(row(page, 'Anil Verma')).toHaveCount(0);
    await page.context().close();
  });
});
