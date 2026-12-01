// @vitest-environment jsdom
/**
 * The UI refresh (dashboard layout, landing page, /login): breadcrumbs, sparklines, trend chips,
 * KPI series, the zod-free sign-in validation and the stale-build check used by `npm run serve`.
 */
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { breadcrumbs, PORTALS, visibleGroups } from '@/config/navigation';
import { percentChange, Sparkline, sparklinePaths, TrendChip } from '@/components/shared/sparkline';
import { validateLogin } from '@/features/auth/login-page';
import { kpiSeries } from '@/features/finance/dashboard-page';

describe('breadcrumbs', () => {
  const admin = visibleGroups(PORTALS.admin, undefined, 'SOCIETY_ADMIN');
  it('shows portal, section and page', () => {
    expect(breadcrumbs(PORTALS.admin, admin, '/admin/units')).toEqual([
      { label: 'Administration', href: '/admin/dashboard' },
      { label: 'Property' },
      { label: 'Units', href: undefined },
    ]);
  });
  it('shows the portal home without a section', () => {
    expect(breadcrumbs(PORTALS.admin, admin, '/admin/dashboard').map((c) => c.label)).toEqual(['Administration', 'Overview']);
  });
  it('adds Details / New / Edit for deeper pages and links back to the list', () => {
    const detail = breadcrumbs(PORTALS.admin, admin, '/admin/residents/42');
    expect(detail.at(-2)).toEqual({ label: 'Residents', href: '/admin/residents' });
    expect(detail.at(-1)).toEqual({ label: 'Details' });
    const finance = visibleGroups(PORTALS.finance, undefined, 'ADMIN');
    expect(breadcrumbs(PORTALS.finance, finance, '/finance/invoices/new').at(-1)).toEqual({ label: 'New' });
    expect(breadcrumbs(PORTALS.finance, finance, '/finance/invoices/7/edit').at(-1)).toEqual({ label: 'Edit' });
  });
  it('prefers the most specific matching item', () => {
    const finance = visibleGroups(PORTALS.finance, undefined, 'ADMIN');
    const trail = breadcrumbs(PORTALS.finance, finance, '/finance/reports/invoices');
    expect(trail.at(-1)?.label).not.toBe('Reports');
  });
  it('falls back to the portal alone for an unknown path', () => {
    expect(breadcrumbs(PORTALS.staff, visibleGroups(PORTALS.staff, undefined, 'STAFF'), '/staff/unknown')).toEqual([
      { label: 'Operations', href: '/staff/dashboard' },
    ]);
  });
});

describe('sparkline', () => {
  it('needs at least two finite values', () => {
    expect(sparklinePaths([], 100, 30)).toBeNull();
    expect(sparklinePaths([5], 100, 30)).toBeNull();
    expect(sparklinePaths([NaN, 3], 100, 30)).toBeNull();
  });
  it('maps the highest value to the top and the lowest to the bottom', () => {
    const p = sparklinePaths([0, 10], 100, 30)!;
    expect(p.line).toBe('M2.00 28.00 L98.00 2.00');
    expect(p.area).toBe('M2.00 28.00 L98.00 2.00 L98.00 30 L2.00 30 Z');
  });
  it('draws a flat series through the middle', () => {
    expect(sparklinePaths([4, 4, 4], 100, 30)!.line).toBe('M2.00 15.00 L50.00 15.00 L98.00 15.00');
  });
  it('is decorative unless given a label', () => {
    const { container, rerender } = render(<Sparkline values={[1, 2, 3]} />);
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    rerender(<Sparkline values={[1, 2, 3]} label="Rising" />);
    expect(screen.getByRole('img', { name: 'Rising' })).toBeTruthy();
  });
});

describe('trend chip', () => {
  it('computes percentage change, or null without a base', () => {
    expect(percentChange(110, 100)).toBeCloseTo(10);
    expect(percentChange(-50, -100)).toBeCloseTo(50);
    expect(percentChange(5, 0)).toBeNull();
    expect(percentChange(5, null)).toBeNull();
  });
  it('says whether the change is up or down, in words for screen readers', () => {
    const { container, rerender } = render(<TrendChip change={12.345} />);
    expect(container.textContent).toBe('+12.3% higher than before');
    rerender(<TrendChip change={-4} higherIsBetter={false} />);
    expect(container.textContent).toBe('−4.0% lower than before');
    rerender(<TrendChip change={0.01} />);
    expect(container.textContent).toBe('0% no change');
    rerender(<TrendChip change={null} />);
    expect(container.textContent).toBe('');
  });
  it('colours by whether the movement is good', () => {
    const { container, rerender } = render(<TrendChip change={10} higherIsBetter={false} />);
    expect(container.firstElementChild?.className).toContain('destructive');
    rerender(<TrendChip change={-10} higherIsBetter={false} />);
    expect(container.firstElementChild?.className).toContain('success');
  });
});

describe('finance KPI sparklines', () => {
  const trend = [
    { revenue: 10, expenses: 4, net: 6 },
    { revenue: 12, expenses: 5, net: 7 },
  ];
  it('use the matching trend series for flows only', () => {
    expect(kpiSeries('REVENUE', trend)).toEqual([10, 12]);
    expect(kpiSeries('EXPENSES', trend)).toEqual([4, 5]);
    expect(kpiSeries('NET_PROFIT', trend)).toEqual([6, 7]);
    expect(kpiSeries('RECEIVABLES', trend)).toBeUndefined();
  });
});

describe('sign-in validation (no schema library on /login)', () => {
  it('keeps the old messages', () => {
    expect(validateLogin({ email: '', password: '' })).toEqual({ email: 'Enter a valid email address', password: 'Enter your password' });
    expect(validateLogin({ email: 'not-an-email', password: 'x' })).toEqual({ email: 'Enter a valid email address' });
  });
  it('accepts a valid email with surrounding spaces', () => {
    expect(validateLogin({ email: '  admin@soca.com ', password: 'password' })).toEqual({});
  });
});
