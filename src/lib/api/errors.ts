import { isAxiosError } from 'axios';

/**
 * Turns any thrown value into a sentence a person can act on. Understands the backend's
 * ErrorResponse ({ message, errors }), plain-text bodies and network failures.
 */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Try again.'): string {
  if (isAxiosError(error)) {
    if (!error.response) {
      return 'Cannot reach the server. Check your connection and that the backend is running.';
    }
    const data = error.response.data as unknown;
    if (typeof data === 'string' && data.trim()) return data.trim();
    if (data && typeof data === 'object') {
      const d = data as { message?: unknown; errors?: unknown; error?: unknown };
      if (d.errors && typeof d.errors === 'object') {
        const first = Object.values(d.errors as Record<string, unknown>).find((v) => typeof v === 'string');
        if (typeof first === 'string') return first;
      }
      if (typeof d.message === 'string' && d.message.trim()) return d.message.trim();
    }
    if (error.response.status === 403) return 'You do not have permission to do this.';
    if (error.response.status === 404) return 'The requested record was not found.';
    if (error.response.status >= 500) return fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function getStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}
