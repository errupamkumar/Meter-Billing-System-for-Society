#!/usr/bin/env node
/**
 * Seeds a realistic demo / QA dataset through the public REST API (no direct DB writes), so the
 * seed itself exercises the real business logic: onboarding, hierarchy, meters, readings, billing,
 * payments, ledger, bookings, community, support and notifications.
 *
 * Prerequisites: backend running with the "demo" profile (creates super@platform.com).
 * Usage:        node scripts/seed-demo.mjs            (API_BASE_URL defaults to http://localhost:8080/api)
 * Idempotent:   a society whose admin already exists is skipped.
 *
 * All accounts use the password "password".
 */

const API = process.env.API_BASE_URL ?? 'http://localhost:8080/api';
const PASSWORD = 'password';

// ---------------------------------------------------------------- helpers
async function call(token, method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const err = new Error(`${method} ${path} -> ${res.status} ${typeof data === 'string' ? data : JSON.stringify(data)}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

const login = async (email) => (await call(null, 'POST', '/auth/login', { email, password: PASSWORD })).token;

/** ISO local date-time without zone, as the backend's LocalDateTime expects. */
function at(date, hour = 10, minute = 0) {
  const d = new Date(date);
  d.setHours(hour, minute, 0, 0);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:00`;
}
function monthsAgo(n, day) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - n);
  d.setDate(day);
  return d;
}
/** Current local time as LocalDateTime (payments must not predate today's bills). */
function nowLocal() {
  const d = new Date();
  return at(d, d.getHours(), d.getMinutes());
}
function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}
const log = (...a) => console.log('  ', ...a);

// ---------------------------------------------------------------- society definitions
const SOCIETIES = [
  {
    key: 'A',
    onboard: {
      societyName: 'Ashiana Greens',
      address: 'NH 33, Dimna Road, Jamshedpur',
      state: 'Jharkhand',
      stateCode: '20',
      companyName: 'Ashiana Maintenance Services Pvt Ltd',
      gstin: '20AAACA1234F1Z5',
      pan: 'AAACA1234F',
      regnNo: 'U70102JH2011PTC001234',
      adminName: 'Ritu Sharma',
      adminEmail: 'admin@soca.com',
      adminPassword: PASSWORD,
    },
    staff: [{ name: 'Manoj Kumar', email: 'staff@soca.com', phone: '+919876500101' }],
    buildings: [
      { name: 'Tower A', type: 'Flats', meterCapacityWatts: 2000 },
      { name: 'Tower B', type: 'Flats', meterCapacityWatts: 1500 },
      { name: 'Villa Row', type: 'Villa', meterCapacityWatts: 5000 },
    ],
    // unit number, building index, area, resident (or null), relationship.
    // Every billed unit needs an OWNER: LedgerService posts bills against the owner and the whole
    // bill is rolled back when there is none (pre-existing rule, see docs/QA-REPORT.md, D-01).
    units: [
      ['A-101', 0, '1250.00', { name: 'Anil Verma', email: 'res1@soca.com', phone: '+919876500201' }, 'OWNER'],
      ['A-102', 0, '1300.00', { name: 'Priya Nair', email: 'res2@soca.com', phone: '+919876500202' }, 'OWNER'],
      ['A-201', 0, '1250.00', { name: 'Suresh Iyer', email: 'res3@soca.com', phone: '+919876500203' }, 'OWNER'],
      ['B-101', 1, '1450.00', { name: 'Kavita Das', email: 'res4@soca.com', phone: '+919876500204' }, 'OWNER'],
      ['B-102', 1, '1450.00', null, null],
      ['V-01', 2, '2600.00', { name: 'Rahul Mehta', email: 'res5@soca.com', phone: '+919876500205' }, 'OWNER'],
    ],
    configs: [
      { description: 'Maintenance charge (flats)', buildingType: 'Flats', rate: '2.5000', rateUnit: 'sq.ft.', calculationBasis: 'AREA', taxable: true, displayOrder: 10, sacCode: '995419' },
      { description: 'Maintenance charge (villas)', buildingType: 'Villa', rate: '3500.0000', rateUnit: 'fixed', calculationBasis: 'FIXED_AMOUNT', taxable: true, displayOrder: 10, sacCode: '995419' },
      { description: 'Electricity consumption', buildingType: null, rate: '8.5000', rateUnit: 'kWh', calculationBasis: 'USAGE', taxable: false, displayOrder: 20, sacCode: null },
      { description: 'Sinking fund', buildingType: null, rate: '0.5000', rateUnit: 'sq.ft.', calculationBasis: 'AREA', taxable: false, displayOrder: 30, sacCode: null },
      { description: 'Water charges', buildingType: null, rate: '300.0000', rateUnit: 'fixed', calculationBasis: 'FIXED_AMOUNT', taxable: false, displayOrder: 40, sacCode: null },
    ],
    settings: { gstRate: 18, lateFeePercentage: 2, electricityRate: 8.5, paymentGatewayEnabled: false, reminderDaysBeforeDueDate: 3, defaultDueDaysOffset: 15 },
    full: true,
  },
  {
    key: 'B',
    onboard: {
      societyName: 'Palm Meadows',
      address: 'Sector 21, Kharghar, Navi Mumbai',
      state: 'Maharashtra',
      stateCode: '27',
      companyName: 'Palm Meadows Facility Management LLP',
      gstin: '27AAKFP5678K1Z2',
      pan: 'AAKFP5678K',
      regnNo: 'AAB-4521',
      adminName: 'Farhan Qureshi',
      adminEmail: 'admin@socb.com',
      adminPassword: PASSWORD,
    },
    staff: [{ name: 'Sunita Patil', email: 'staff@socb.com', phone: '+919876500301' }],
    buildings: [{ name: 'Palm Court', type: 'Flats', meterCapacityWatts: 1800 }],
    units: [
      ['PC-11', 0, '980.00', { name: 'Neha Joshi', email: 'res1@socb.com', phone: '+919876500401' }, 'OWNER'],
      ['PC-12', 0, '1020.00', { name: 'Vikram Rao', email: 'res2@socb.com', phone: '+919876500402' }, 'OWNER'],
    ],
    // Society B bills like a typical co-operative housing society (configuration only, no special code):
    // annual per-sq-ft funds billed monthly, fixed service charges, parking per unit, non-occupancy as
    // 10% of service charges for tenanted flats, 21% a year interest on arrears, no GST, society-standard bill.
    configs: [
      { description: 'Sinking Fund', buildingType: null, rate: '2.5000', rateUnit: 'sq.ft.', calculationBasis: 'AREA', ratePeriod: 'ANNUAL', taxable: false, displayOrder: 10, sacCode: null },
      { description: 'Repair Fund', buildingType: null, rate: '7.5000', rateUnit: 'sq.ft.', calculationBasis: 'AREA', ratePeriod: 'ANNUAL', taxable: false, displayOrder: 20, sacCode: null },
      { description: 'Service Charges', buildingType: null, rate: '1200.0000', rateUnit: 'fixed', calculationBasis: 'FIXED_AMOUNT', taxable: false, displayOrder: 30, sacCode: null },
      { description: 'Parking Charges', buildingType: null, rate: '0.0000', rateUnit: 'fixed', calculationBasis: 'FIXED_AMOUNT', taxable: false, displayOrder: 40, sacCode: null },
      { description: 'Non-Occupancy Charges', buildingType: null, rate: '10.0000', rateUnit: 'Other', calculationBasis: 'PERCENT_OF_HEAD', baseOf: 'Service Charges', applicability: 'TENANT_OCCUPIED', taxable: false, displayOrder: 50, sacCode: null },
      { description: 'Electricity consumption', buildingType: null, rate: '9.0000', rateUnit: 'kWh', calculationBasis: 'USAGE', taxable: false, displayOrder: 60, sacCode: null },
    ],
    unitCharges: [['PC-12', 'Parking Charges', 300, 'Car and two-wheeler slot']],
    profile: {
      billNumberFormat: '{SEQ}/{FY}',
      billNumberPrefix: '',
      billNumberPadding: 1,
      billDateRule: 'FIRST_OF_PERIOD',
      dueRule: 'DAY_OF_MONTH',
      dueDayOfMonth: 15,
      interestMethod: 'ANNUAL_RATE_MONTHLY',
      interestRateAnnual: 21,
      interestLabel: 'Interest@{RATE}%',
      interestRounding: 'NEAREST_RUPEE',
      gstApplicable: false,
      lineRounding: 'NEAREST_RUPEE',
      totalRounding: 'NEAREST_RUPEE',
      layout: 'SOCIETY_STANDARD',
      billTitle: 'Maintenance Bill',
      registrationNumber: 'Regn. No. NBOM/CIDCO/HSG/(TC)/4521/2012',
      unitLabel: 'Flat No',
      commercialUnitLabel: 'Shop No',
      showZeroLines: true,
      notes: 'Overdue interest is charged at 21% a year.\nShare your payment details with the treasurer.',
      payeeName: 'Palm Meadows CHS Ltd',
      bankDetails: 'Demo Bank A/C 000111222333, IFSC DEMO0000001',
      signatoryFor: 'For {SOCIETY}',
      signatoryTitle: 'Hon. Chairman / Secretary / Treasurer',
      footerNote: 'This is a computer-generated document. No signature is required.',
    },
    settings: { gstRate: 18, lateFeePercentage: 1.5, electricityRate: 9, paymentGatewayEnabled: false, reminderDaysBeforeDueDate: 5, defaultDueDaysOffset: 10 },
    full: false,
  },
];

// ---------------------------------------------------------------- seeding
async function seedSociety(superToken, def) {
  console.log(`\nSociety ${def.key}: ${def.onboard.societyName}`);
  try {
    await call(superToken, 'POST', '/platform/societies', def.onboard);
    log('onboarded society + admin', def.onboard.adminEmail);
  } catch (e) {
    if (e.status === 400 || e.status === 409 || String(e.message).includes('already exists')) {
      log('already onboarded, skipping (drop the database to reseed)');
      return;
    }
    throw e;
  }

  const admin = await login(def.onboard.adminEmail);
  const me = await call(null, 'POST', '/auth/login', { email: def.onboard.adminEmail, password: PASSWORD });
  const societyId = me.societyId;

  // Settings (all six fields; see docs/MIGRATION.md about the old partial save)
  await call(admin, 'PUT', '/settings/global', def.settings);
  log('settings saved');

  // Hierarchy
  const buildings = [];
  for (const b of def.buildings) {
    buildings.push(await call(admin, 'POST', '/buildings', { ...b, housingComplexId: societyId }));
  }
  log(`${buildings.length} buildings`);

  const staffIds = [];
  for (const s of def.staff) {
    const u = await call(admin, 'POST', '/users', { ...s, password: PASSWORD, role: 'STAFF', status: 'ACTIVE' });
    staffIds.push(u.id);
  }

  const units = [];
  for (const [number, bIdx, area, resident, relation] of def.units) {
    const unit = await call(admin, 'POST', '/units', { number, buildingId: buildings[bIdx].id, areaSqFt: area });
    let residentId = null;
    if (resident) {
      const u = await call(admin, 'POST', '/users', { ...resident, password: PASSWORD, role: 'RESIDENT', status: 'ACTIVE' });
      residentId = u.id;
      await call(admin, 'POST', `/units/${unit.id}/residents/${residentId}?relationshipType=${relation}`);
    }
    units.push({ ...unit, residentId, resident });
  }
  log(`${units.length} units, ${units.filter((u) => u.residentId).length} residents`);

  // Meters
  const meterPrefix = def.key === 'A' ? 'AG' : 'PM';
  for (const u of units) {
    await call(admin, 'POST', '/meters', {
      id: `${meterPrefix}-EM-${u.number}`,
      type: 'UNIT',
      utilityType: 'ELECTRICITY',
      locationDescription: `Unit ${u.number} main meter`,
      unitId: u.id,
    });
  }
  await call(admin, 'POST', '/meters', {
    id: `${meterPrefix}-EM-${def.buildings[0].name.replace(/\s+/g, '').toUpperCase()}-LIFT`,
    type: 'BUILDING_COMMON',
    utilityType: 'ELECTRICITY',
    locationDescription: `${def.buildings[0].name} lifts and corridors`,
    buildingId: buildings[0].id,
  });
  await call(admin, 'POST', '/meters', {
    id: `${meterPrefix}-EM-COMMON`,
    type: 'COMPLEX_COMMON',
    utilityType: 'ELECTRICITY',
    locationDescription: 'Street lights and pumps',
    complexId: societyId,
  });
  log(`${units.length + 2} meters`);

  // Readings (entered by staff): three monthly readings per unit meter
  const staff = await login(def.staff[0].email);
  let flagged = false;
  for (const [i, u] of units.entries()) {
    const base = 4200 + i * 730;
    const usage = [0, 182 + i * 23, 205 + i * 19];
    let value = base;
    for (let m = 3; m >= 1; m--) {
      value += usage[3 - m];
      await call(staff, 'POST', `/meters/${meterPrefix}-EM-${u.number}/readings`, {
        readingValue: value,
        readingDate: at(monthsAgo(m, 26 - i), 9 + (i % 4), 15),
        notes: m === 1 ? 'Monthly reading' : null,
      });
    }
    if (def.full && !flagged && i === units.length - 2) {
      // A deliberately low reading so the "flagged readings" review flow has data.
      await call(staff, 'POST', `/meters/${meterPrefix}-EM-${u.number}/readings`, {
        readingValue: value - 40,
        readingDate: at(daysFromNow(-2), 11, 40),
        notes: 'Display was hard to read, please re-check',
      });
      flagged = true;
    }
  }
  const common = [[9100, 9420, 9760], [3100, 3260, 3415]];
  for (const [mIdx, id] of [`${meterPrefix}-EM-COMMON`, `${meterPrefix}-EM-${def.buildings[0].name.replace(/\s+/g, '').toUpperCase()}-LIFT`].entries()) {
    for (let m = 3; m >= 1; m--) {
      await call(staff, 'POST', `/meters/${id}/readings`, { readingValue: common[mIdx][3 - m], readingDate: at(monthsAgo(m, 27), 8, 30) });
    }
  }
  log('readings entered');

  // Bill format and rules (societies without one keep the default numbering)
  if (def.profile) {
    const current = await call(admin, 'GET', '/billing-profile');
    await call(admin, 'PUT', '/billing-profile', { ...current, ...def.profile, sampleBillNumber: undefined, warnings: undefined });
    log('bill format and rules saved');
  }

  // Charge heads (a percentage head names its base head by description)
  const headIds = {};
  for (const { baseOf, ...c } of def.configs) {
    const saved = await call(admin, 'POST', '/billing-config', {
      ...c,
      baseConfigId: baseOf ? headIds[baseOf] : null,
      housingComplexId: societyId,
      validFrom: `${new Date().getFullYear() - 1}-04-01`,
      validUntil: null,
    });
    headIds[c.description] = saved.id;
  }
  log(`${def.configs.length} charge heads`);
  for (const [unitNumber, head, amount, note] of def.unitCharges ?? []) {
    const unit = units.find((u) => u.number === unitNumber);
    await call(admin, 'PUT', '/unit-charges', { unitId: unit.id, billItemConfigId: headIds[head], amount, excluded: false, note });
  }
  if (def.unitCharges?.length) log(`${def.unitCharges.length} unit charges`);

  // Bills for last month (generated by staff), then payments
  const last = monthsAgo(1, 1);
  const bills = [];
  for (const u of units.filter((x) => x.residentId)) {
    const bill = await call(staff, 'POST', `/billing/generate?unitId=${u.id}&year=${last.getFullYear()}&month=${last.getMonth() + 1}`);
    bills.push({ unit: u, bill });
  }
  log(`${bills.length} bills generated`);

  if (bills[0]) {
    await call(staff, 'POST', '/payments/record', {
      billId: bills[0].bill.id,
      amountPaid: Number(bills[0].bill.amountDue),
      paymentDate: nowLocal(),
      paymentMode: 'Bank Transfer',
      transactionId: 'UTR4521889031',
      notes: 'NEFT from HDFC Bank',
    });
  }
  if (bills[1]) {
    await call(staff, 'POST', '/payments/record', {
      billId: bills[1].bill.id,
      amountPaid: Math.round(Number(bills[1].bill.amountDue) * 0.5),
      paymentDate: nowLocal(),
      paymentMode: 'Cheque',
      transactionId: '004512',
      notes: 'Part payment, balance next week',
    });
  }
  if (bills[2] && def.full) {
    await call(staff, 'POST', '/payments/record', {
      billId: bills[2].bill.id,
      amountPaid: Number(bills[2].bill.amountDue),
      paymentDate: nowLocal(),
      paymentMode: 'Cash',
      notes: 'Paid at office counter',
    });
  }
  log('payments recorded');

  if (!def.full) return;

  // Amenities and bookings
  const hall = await call(admin, 'POST', '/amenities', {
    name: 'Clubhouse hall', category: 'HALL', description: 'Seats 80, with kitchenette',
    fee: 1500, maxConcurrentBookings: 1, advanceBookingDays: 45, requiresApproval: true, active: true,
  });
  await call(admin, 'POST', '/amenities', {
    name: 'Gym', category: 'GYM', fee: 0, maxConcurrentBookings: 8, advanceBookingDays: 7, requiresApproval: false, active: true,
  });
  await call(admin, 'POST', '/amenities', {
    name: 'Swimming pool', category: 'POOL', fee: 200, maxConcurrentBookings: 12, advanceBookingDays: 14, requiresApproval: true, active: true,
  });
  const res1 = await login(units[0].resident.email);
  const res2 = await login(units[1].resident.email);
  await call(res1, 'POST', '/bookings', { amenityId: hall.id, startAt: at(daysFromNow(9), 18), endAt: at(daysFromNow(9), 22), notes: 'Daughter’s birthday' });
  await call(res2, 'POST', '/bookings', { amenityId: hall.id, startAt: at(daysFromNow(16), 11), endAt: at(daysFromNow(16), 14), notes: 'Book club meet' });
  log('3 amenities, 2 pending bookings');

  // Community
  const announcements = await call(admin, 'POST', '/channels', { name: 'Announcements', description: 'Official notices from the managing committee', type: 'ANNOUNCEMENT' });
  const general = await call(admin, 'POST', '/channels', { name: 'General', description: 'Neighbourhood chat', type: 'DISCUSSION' });
  const notice = await call(admin, 'POST', '/posts', { channelId: announcements.id, body: 'Water tank cleaning on Saturday from 10:00 to 14:00. Please store water the night before.' });
  await call(admin, 'PUT', `/posts/${notice.id}/pin?pinned=true`);
  const post = await call(res1, 'POST', '/posts', { channelId: general.id, body: 'Does anyone have a recommendation for a reliable AC service technician?' });
  await call(res2, 'POST', `/posts/${post.id}/comments`, { body: 'Cool Air Services did ours last month, quick and fairly priced.' });
  await call(res2, 'PUT', `/posts/${post.id}/like`);
  log('2 channels, posts and comments');

  // Support tickets
  const t1 = await call(res1, 'POST', '/support-tickets', {
    title: 'Kitchen sink leaking under the cabinet',
    description: 'Water collects under the sink after every use. Started two days ago.',
    category: 'PLUMBING', priority: 'HIGH',
  });
  await call(res2, 'POST', '/support-tickets', {
    title: 'Clarification on electricity charges',
    description: 'My electricity line item looks higher than last month though usage is similar. Please explain.',
    category: 'BILLING_QUERY', priority: 'MEDIUM',
  });
  await call(admin, 'PUT', `/support-tickets/${t1.id}/assign`, { staffUserId: staffIds[0] });
  await call(staff, 'PUT', `/support-tickets/${t1.id}/status`, { status: 'IN_PROGRESS' });
  await call(staff, 'POST', `/support-tickets/${t1.id}/comments`, { text: 'Plumber is scheduled for tomorrow between 10 and 12.' });
  log('2 support tickets');

  // Notifications
  await call(admin, 'POST', '/notifications', {
    title: 'Maintenance bills are out',
    message: `Bills for ${last.toLocaleString('en-IN', { month: 'long', year: 'numeric' })} are available in the resident portal. Please pay before the due date to avoid late fees.`,
    targetType: 'ALL_RESIDENTS',
  });
  await call(staff, 'POST', '/notifications/broadcast', {
    title: 'Lift maintenance in Tower A',
    message: 'Lift 2 will be under maintenance on Friday between 14:00 and 16:00.',
    category: 'MAINTENANCE',
    channels: ['IN_APP'],
  });
  log('notifications sent');

  await seedFinance(admin);
}

/** yyyy-MM-dd in local time */
function isoDay(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * Finance and accounting demo data: the finance team, opening balances, customers and vendors,
 * invoices in every state, three months of expenses, and society billing posted to the books.
 */
async function seedFinance(admin) {
  const team = [
    { name: 'Asha Rao', email: 'accountant@soca.com', role: 'ACCOUNTANT', phone: '+919876500401' },
    { name: 'Bilal Khan', email: 'billing@soca.com', role: 'BILLING_USER', phone: '+919876500402' },
    { name: 'Vera Joseph', email: 'viewer@soca.com', role: 'VIEWER', phone: '+919876500403' },
  ];
  for (const u of team) await call(admin, 'POST', '/users', { ...u, password: PASSWORD, status: 'ACTIVE' });
  log('finance team: accountant, billing user, viewer');

  const accountant = await login('accountant@soca.com');
  const billing = await login('billing@soca.com');
  const accounts = await call(accountant, 'GET', '/finance/accounts');
  const acc = (code) => accounts.find((a) => a.code === code).id;
  const now = new Date();
  const fyStart = new Date(now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1, 3, 1);
  const day = (monthsBack, d) => isoDay(monthsAgo(monthsBack, d));
  const voucher = (type, date, narration, lines, reference) => call(accountant, 'POST', '/finance/vouchers', { type, date, narration, reference, lines });

  await voucher('RECEIPT', isoDay(fyStart), 'Opening balance: corpus fund held in the society bank account', [
    { accountId: acc('3100'), debit: 350000 },
    { accountId: acc('1000'), credit: 350000 },
  ]);
  await voucher('RECEIPT', isoDay(fyStart), 'Opening balance: sinking fund', [
    { accountId: acc('3100'), debit: 120000 },
    { accountId: acc('1100'), credit: 120000 },
  ]);
  await voucher('CONTRA', day(2, 2), 'Cash withdrawn for petty expenses', [
    { accountId: acc('3000'), debit: 25000 },
    { accountId: acc('3100'), credit: 25000 },
  ], 'CHQ 000231');
  await voucher('PAYMENT', day(2, 10), 'Fixed deposit placed with SBI for 1 year', [
    { accountId: acc('3500'), debit: 100000 },
    { accountId: acc('3100'), credit: 100000 },
  ], 'FD 44120');
  await voucher('RECEIPT', day(1, 28), 'Interest on savings account credited', [
    { accountId: acc('3100'), debit: 1850 },
    { accountId: acc('4200'), credit: 1850 },
  ]);
  log('opening balances, contra, FD and interest vouchers');

  const party = (body) => call(accountant, 'POST', '/finance/parties', body);
  const sharma = await party({ name: 'Sharma Caterers', type: 'CUSTOMER', gstin: '20AAACS1234F1Z5', email: 'accounts@sharmacaterers.in', phone: '+919431000111', address: 'Main Road, Bistupur, Jamshedpur' });
  const greenleaf = await party({ name: 'Green Leaf Events', type: 'CUSTOMER', gstin: '20AABCG5678K1Z2', phone: '+919431000222', address: 'Sakchi, Jamshedpur' });
  const towers = await party({ name: 'Indus Towers Ltd', type: 'CUSTOMER', gstin: '20AAACI1234M1ZQ', email: 'billing@industowers.example', address: 'Ranchi' });
  const secure = await party({ name: 'SecureGuard Services', type: 'VENDOR', gstin: '20AAFCS9087P1Z9', phone: '+919431000333' });
  const jusco = await party({ name: 'Tata Steel UISL (power)', type: 'VENDOR' });
  const raju = await party({ name: 'Raju Plumbing Works', type: 'VENDOR', phone: '+919431000444' });
  const sparkle = await party({ name: 'Sparkle Housekeeping', type: 'VENDOR', gstin: '20AAKFS2211Q1Z3' });
  log('7 customers and vendors');

  const invoice = (token, body) => call(token, 'POST', '/finance/invoices', body);
  const inv1 = await invoice(billing, {
    partyId: greenleaf.id, date: day(2, 12), interState: false, issue: true, notes: 'Wedding reception, community hall',
    lines: [
      { description: 'Community hall hire (2 days)', hsnSac: '997212', quantity: 2, rate: 7500, taxRate: 18, accountId: acc('4100') },
      { description: 'Cleaning charges', quantity: 1, rate: 1500, taxRate: 18, accountId: acc('4100') },
    ],
  });
  await call(billing, 'POST', `/finance/invoices/${inv1.id}/receipts`, { date: day(2, 20), amount: inv1.total, accountId: acc('3100'), mode: 'Bank transfer', reference: 'UTR209881' });
  const inv2 = await invoice(billing, {
    partyId: sharma.id, date: day(1, 8), interState: false, issue: true, notes: 'Annual day dinner',
    lines: [
      { description: 'Community hall hire', hsnSac: '997212', quantity: 1, rate: 5000, taxRate: 18, accountId: acc('4100') },
      { description: 'Sound system', hsnSac: '997329', quantity: 1, rate: 1000, taxRate: 18, accountId: acc('4100') },
    ],
  });
  await call(billing, 'POST', `/finance/invoices/${inv2.id}/receipts`, { date: day(1, 15), amount: 3000, accountId: acc('3100'), mode: 'UPI', reference: 'UPI-55120' });
  await invoice(accountant, {
    partyId: towers.id, date: isoDay(daysFromNow(-40)), dueDate: isoDay(daysFromNow(-25)), interState: true, issue: true, notes: 'Rooftop space rent for the mobile tower, quarterly',
    lines: [{ description: 'Rooftop space rent', hsnSac: '997212', quantity: 1, rate: 25000, taxRate: 18, accountId: acc('4300') }],
  });
  await invoice(billing, {
    partyId: sharma.id, date: isoDay(now), interState: false, issue: false,
    lines: [{ description: 'Parking for event guests', quantity: 20, rate: 100, taxRate: 18, accountId: acc('4110') }],
  });
  log('4 invoices (paid, part paid, overdue, draft)');

  const expense = (body) => call(accountant, 'POST', '/finance/expenses', body);
  for (const m of [2, 1]) {
    await expense({ date: day(m, 5), accountId: acc('5100'), vendorId: secure.id, description: 'Security guards, 6 posts', amount: 45000, taxRate: 18, paidFromAccountId: acc('3100'), reference: `SG/${m}` });
    await expense({ date: day(m, 7), accountId: acc('5000'), vendorId: jusco.id, description: 'Common area electricity', amount: 12000 + m * 900, taxRate: 0, paidFromAccountId: acc('3100') });
    await expense({ date: day(m, 9), accountId: acc('5110'), vendorId: sparkle.id, description: 'Housekeeping contract', amount: 18000, taxRate: 18, paidFromAccountId: acc('3100') });
  }
  await expense({ date: day(0, 3), accountId: acc('5100'), vendorId: secure.id, description: 'Security guards, 6 posts', amount: 45000, taxRate: 18, dueDate: day(0, 20), reference: 'SG/0' });
  await expense({ date: day(0, 4), accountId: acc('5000'), vendorId: jusco.id, description: 'Common area electricity', amount: 11800, taxRate: 0, paidFromAccountId: acc('3100') });
  await expense({ date: day(0, 6), accountId: acc('5400'), description: 'Stationery and printing', amount: 1450, taxRate: 0, paidFromAccountId: acc('3000') });
  await expense({ date: isoDay(daysFromNow(-20)), accountId: acc('5200'), vendorId: raju.id, description: 'Pump repair, Tower B', amount: 8500, taxRate: 18, dueDate: isoDay(daysFromNow(-5)), reference: 'RPW-118' });
  await expense({ date: day(1, 25), accountId: acc('5500'), description: 'Bank charges', amount: 250, taxRate: 18, paidFromAccountId: acc('3100') });
  log('11 expenses (paid, owed and overdue)');

  const synced = await call(accountant, 'POST', '/finance/sync');
  log(`society billing posted: ${synced.billsPosted} bills, ${synced.paymentsPosted} payments`);
}

async function main() {
  console.log(`Seeding demo data via ${API}`);
  const superToken = await login('super@platform.com').catch(() => {
    throw new Error('Could not log in as super@platform.com. Start the backend with the "demo" profile first.');
  });
  for (const def of SOCIETIES) {
    await seedSociety(superToken, def);
  }
  console.log('\nDone. Sign in with any seeded account, password "password":');
  console.log('  super@platform.com · admin@soca.com · staff@soca.com · res1@soca.com … res5@soca.com');
  console.log('  admin@socb.com · staff@socb.com · res1@socb.com · res2@socb.com');
  console.log('  finance: accountant@soca.com · billing@soca.com · viewer@soca.com');
}

main().catch((e) => {
  console.error('\nSeed failed:', e.message);
  process.exit(1);
});
