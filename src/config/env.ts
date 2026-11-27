/**
 * Typed access to public runtime configuration. Everything the browser needs from the environment
 * goes through here, so a new setting is added in one place.
 */
const DEFAULT_API_BASE_URL = 'http://localhost:8080/api';

export const env = {
  /** Spring Boot API base URL, including the `/api` suffix. */
  apiBaseUrl: (process.env.NEXT_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, ''),
  /** Show the seeded demo accounts on the sign-in screen (local/demo environments only). */
  showDemoAccounts: process.env.NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS === 'true',
} as const;

/** Server origin without the `/api` suffix (used for the SSE stream URL). */
export const apiOrigin = env.apiBaseUrl.endsWith('/api') ? env.apiBaseUrl.slice(0, -4) : env.apiBaseUrl;
