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
    configs: [
      { description: 'Maintenance charge', buildingType: null, rate: '3.0000', rateUnit: 'sq.ft.', calculationBasis: 'AREA', taxable: true, displayOrder: 10, sacCode: '995419' },
      { description: 'Electricity consumption', buildingType: null, rate: '9.0000', rateUnit: 'kWh', calculationBasis: 'USAGE', taxable: false, displayOrder: 20, sacCode: null },
    ],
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

  // Billing configuration
  for (const c of def.configs) {
    await call(admin, 'POST', '/billing-config', {
      ...c,
      housingComplexId: societyId,
      validFrom: `${new Date().getFullYear() - 1}-04-01`,
      validUntil: null,
    });
  }
  log(`${def.configs.length} bill items`);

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
}

main().catch((e) => {
  console.error('\nSeed failed:', e.message);
  process.exit(1);
});
