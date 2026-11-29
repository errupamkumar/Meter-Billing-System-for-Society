// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { isActive, NOTIFICATIONS_HREF, PORTALS, visibleGroups } from '@/config/navigation';
import { clearSession, decodeJwtPayload, getSession, isPortalRole, PORTAL_HOME, saveSession } from '@/lib/auth/session';

const labels = (groups: ReturnType<typeof visibleGroups>) => groups.flatMap((g) => g.items.map((i) => i.label));

describe('portal navigation', () => {
  it('hides items whose society module is disabled', () => {
    const all = labels(visibleGroups(PORTALS.resident, undefined, 'RESIDENT'));
    const noBilling = labels(visibleGroups(PORTALS.resident, { BILLING: false }, 'RESIDENT'));
    expect(all).toContain('Bills');
    expect(noBilling).not.toContain('Bills');
    expect(noBilling).not.toContain('Statement');
    expect(noBilling).toContain('Pay'); // PAYMENTS is a separate module
  });
  it('drops a group that ends up empty', () => {
    const groups = visibleGroups(PORTALS.staff, { METER_READINGS: false }, 'STAFF');
    expect(groups.map((g) => g.label)).not.toContain('Readings');
  });
  it('shows the Societies page to the platform super-admin only', () => {
    expect(labels(visibleGroups(PORTALS.admin, undefined, 'SUPER_ADMIN'))).toContain('Societies');
    expect(labels(visibleGroups(PORTALS.admin, undefined, 'SOCIETY_ADMIN'))).not.toContain('Societies');
  });
  it('marks the active item, with the portal home matching exactly', () => {
    expect(isActive('/admin/residents/123', '/admin/residents', '/admin/dashboard')).toBe(true);
    expect(isActive('/admin/dashboard/x', '/admin/dashboard', '/admin/dashboard')).toBe(false);
    expect(isActive('/admin/units', '/admin/units', '/admin/dashboard')).toBe(true);
  });
  it('sends each portal to its own notifications page (v1 sent everyone to /user)', () => {
    expect(NOTIFICATIONS_HREF.admin).toBe('/admin/notifications');
    expect(NOTIFICATIONS_HREF.staff).toBe('/staff/notifications');
  });
  it('every nav link points inside its portal, except the admin ↔ finance links admins use', () => {
    const crossPortal = new Set(['admin:/finance/dashboard', 'admin:/finance/maintenance/collections', 'finance:/admin/dashboard']);
    for (const portal of Object.values(PORTALS)) {
      for (const item of portal.groups.flatMap((g) => g.items)) {
        expect(item.href.startsWith(portal.basePath) || crossPortal.has(`${portal.role}:${item.href}`)).toBe(true);
      }
    }
  });
});

describe('session', () => {
  // header.payload.signature with payload {"sub":"admin@soca.com","role":"SOCIETY_ADMIN"}
  const token = `x.${btoa(JSON.stringify({ sub: 'admin@soca.com', role: 'SOCIETY_ADMIN' })).replace(/=+$/, '')}.y`;

  beforeEach(() => localStorage.clear());

  it('stores the full identity under the v1 storage keys', () => {
    saveSession({ token, userId: 'u1', name: 'Ritu Sharma', email: 'admin@soca.com', role: 'admin', societyId: 's1' });
    expect(localStorage.getItem('authToken')).toBe(token);
    expect(localStorage.getItem('userId')).toBe('u1');
    expect(localStorage.getItem('userRole')).toBe('admin');
    const s = getSession()!;
    expect(s.name).toBe('Ritu Sharma');
    expect(s.accountRole).toBe('SOCIETY_ADMIN');
  });
  it('ignores the literal strings "undefined" and "null" left by v1', () => {
    localStorage.setItem('authToken', 'undefined');
    localStorage.setItem('userRole', 'admin');
    expect(getSession()).toBeNull();
  });
  it('requires a known portal role', () => {
    localStorage.setItem('authToken', token);
    localStorage.setItem('userRole', 'superuser');
    expect(getSession()).toBeNull();
    expect(isPortalRole('staff')).toBe(true);
  });
  it('clears everything on sign-out', () => {
    saveSession({ token, userId: 'u1', name: 'n', email: 'e', role: 'staff', societyId: null });
    clearSession();
    expect(getSession()).toBeNull();
    expect(localStorage.getItem('userId')).toBeNull();
  });
  it('decodes JWT payloads and tolerates garbage', () => {
    expect(decodeJwtPayload(token)?.sub).toBe('admin@soca.com');
    expect(decodeJwtPayload('nope')).toBeNull();
  });
  it('routes each role to its portal home', () => {
    expect(PORTAL_HOME).toEqual({ admin: '/admin/dashboard', staff: '/staff/dashboard', resident: '/user/dashboard', finance: '/finance/dashboard' });
  });
});
