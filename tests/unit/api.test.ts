import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';
import { getErrorMessage, getStatus } from '@/lib/api/errors';
import { normalizePage } from '@/lib/api/page';
import { cleanParams } from '@/lib/api/resource';

function axiosError(status: number | null, data?: unknown) {
  const config = { headers: new AxiosHeaders() };
  const response = status === null ? undefined : ({ status, data, statusText: '', headers: {}, config } as AxiosResponse);
  return new AxiosError('Request failed', 'ERR', config, {}, response);
}

describe('getErrorMessage', () => {
  it('uses the backend ErrorResponse message', () => {
    expect(getErrorMessage(axiosError(400, { message: 'A user already exists with email x' }))).toBe('A user already exists with email x');
  });
  it('prefers the first field validation error', () => {
    expect(getErrorMessage(axiosError(400, { message: 'Validation failed', errors: { name: 'Name is required' } }))).toBe('Name is required');
  });
  it('uses plain-text bodies', () => {
    expect(getErrorMessage(axiosError(409, 'Resident already assigned'))).toBe('Resident already assigned');
  });
  it('explains network failures', () => {
    expect(getErrorMessage(axiosError(null))).toMatch(/Cannot reach the server/);
  });
  it('falls back for empty 5xx bodies (e.g. bill generation)', () => {
    expect(getErrorMessage(axiosError(500, null), 'Check bill items')).toBe('Check bill items');
  });
  it('maps 403 to a permission message', () => {
    expect(getErrorMessage(axiosError(403, ''))).toBe('You do not have permission to do this.');
  });
  it('reads the status', () => {
    expect(getStatus(axiosError(404))).toBe(404);
    expect(getStatus(new Error('x'))).toBeUndefined();
  });
});

describe('normalizePage', () => {
  it('reads the Spring Data page shape the backend sends today', () => {
    const p = normalizePage({ content: [1, 2], totalElements: 12, totalPages: 6, number: 1, size: 2 });
    expect(p).toEqual({ content: [1, 2], totalElements: 12, totalPages: 6, number: 1, size: 2 });
  });
  it('also reads the VIA_DTO shape, so a future Spring Data setting does not break the UI', () => {
    const p = normalizePage({ content: ['a'], page: { size: 10, number: 0, totalElements: 1, totalPages: 1 } });
    expect(p.totalPages).toBe(1);
    expect(p.content).toEqual(['a']);
  });
  it('wraps plain arrays and handles empty bodies', () => {
    expect(normalizePage([1, 2, 3]).totalElements).toBe(3);
    expect(normalizePage(null).content).toEqual([]);
  });
});

describe('cleanParams', () => {
  it('drops empty filters so they are not sent as ?x=', () => {
    expect(cleanParams({ a: 'x', b: '', c: undefined, d: null, e: 0, f: false })).toEqual({ a: 'x', e: 0, f: false });
  });
});
