/**
 * Browser session: the JWT plus the signed-in user's identity.
 *
 * Storage keys are unchanged from v1 (`authToken`, `userId`, `userName`, `userEmail`, `userRole`),
 * so existing sessions keep working after the upgrade. v1's login page only stored the token, which
 * broke every screen that needed the user id (the resident ledger); `saveSession` now stores all of it.
 */
import { useSyncExternalStore } from 'react';

export type PortalRole = 'admin' | 'staff' | 'resident' | 'finance';

export interface Session {
  token: string;
  userId: string;
  name: string;
  email: string;
  role: PortalRole;
  /** Fine-grained role from the JWT (SUPER_ADMIN, SOCIETY_ADMIN, ADMIN, STAFF, RESIDENT). */
  accountRole: string | null;
  societyId: string | null;
}

const KEYS = {
  token: 'authToken',
  userId: 'userId',
  name: 'userName',
  email: 'userEmail',
  role: 'userRole',
  societyId: 'societyId',
} as const;

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function read(key: string): string | null {
  if (typeof window === 'undefined') return null;
  const v = window.localStorage.getItem(key);
  return v && v !== 'undefined' && v !== 'null' ? v : null;
}

/** Decode a JWT payload without verifying it (verification is the server's job). */
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function isPortalRole(value: unknown): value is PortalRole {
  return value === 'admin' || value === 'staff' || value === 'resident' || value === 'finance';
}

let cached: { raw: string; value: Session | null } | null = null;

export function getSession(): Session | null {
  const token = read(KEYS.token);
  const role = read(KEYS.role);
  const raw = [token, read(KEYS.userId), read(KEYS.name), read(KEYS.email), role, read(KEYS.societyId)].join('|');
  if (cached && cached.raw === raw) return cached.value;

  let value: Session | null = null;
  if (token && isPortalRole(role)) {
    const claims = decodeJwtPayload(token);
    value = {
      token,
      userId: read(KEYS.userId) ?? '',
      name: read(KEYS.name) ?? '',
      email: read(KEYS.email) ?? (typeof claims?.sub === 'string' ? claims.sub : ''),
      role,
      accountRole: typeof claims?.role === 'string' ? claims.role : null,
      societyId: read(KEYS.societyId),
    };
  }
  cached = { raw, value };
  return value;
}

export function getToken(): string | null {
  return read(KEYS.token);
}

export function saveSession(s: Omit<Session, 'accountRole'>) {
  const store = window.localStorage;
  store.setItem(KEYS.token, s.token);
  store.setItem(KEYS.userId, s.userId);
  store.setItem(KEYS.name, s.name);
  store.setItem(KEYS.email, s.email);
  store.setItem(KEYS.role, s.role);
  if (s.societyId) store.setItem(KEYS.societyId, s.societyId);
  else store.removeItem(KEYS.societyId);
  emit();
}

export function clearSession() {
  if (typeof window === 'undefined') return;
  Object.values(KEYS).forEach((k) => window.localStorage.removeItem(k));
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (!e.key || (Object.values(KEYS) as string[]).includes(e.key)) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

/** Reactive session for components. `undefined` while rendering on the server / before hydration. */
export function useSession(): Session | null | undefined {
  return useSyncExternalStore(subscribe, getSession, () => undefined);
}

/** Where each portal role lands after sign-in. */
export const PORTAL_HOME: Record<PortalRole, string> = {
  admin: '/admin/dashboard',
  staff: '/staff/dashboard',
  resident: '/user/dashboard',
  finance: '/finance/dashboard',
};

/**
 * Who may open a portal. Society admins also work in the finance portal (it is part of their job);
 * every other role uses only its own portal.
 */
export function canEnterPortal(sessionRole: PortalRole, portal: PortalRole) {
  return sessionRole === portal || (portal === 'finance' && sessionRole === 'admin');
}
