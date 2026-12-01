import axios from 'axios';
import { env } from '@/config/env';
import { clearSession, getToken } from '@/lib/auth/session';
import { notify } from '@/lib/notify';

/**
 * The single HTTP client for the Spring Boot API. Attaches the JWT and handles expired sessions
 * in one place; feature modules never configure axios themselves.
 */
export const api = axios.create({
  baseURL: env.apiBaseUrl,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30_000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let redirecting = false;

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const isLogin = String(error?.config?.url ?? '').includes('/auth/login');
    if (status === 401 && !isLogin && typeof window !== 'undefined') {
      clearSession();
      if (window.location.pathname !== '/login' && window.location.pathname !== '/' && !redirecting) {
        redirecting = true;
        notify.error('Your session has expired', 'Sign in again to continue');
        // Full reload on purpose: drops every cached query and in-memory state of the expired session.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  },
);
