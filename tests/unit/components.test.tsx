// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DataTable, matchesQuery } from '@/components/shared/data-table';
import { BILL_STATUS, StatusBadge, TICKET_STATUS } from '@/components/shared/status';

afterEach(cleanup);

describe('StatusBadge', () => {
  it('renders the configured label', () => {
    render(<StatusBadge map={BILL_STATUS} value="GENERATED" />);
    expect(screen.getByText('Due')).toBeTruthy();
  });
  it('humanizes statuses without a custom label', () => {
    render(<StatusBadge map={TICKET_STATUS} value="IN_PROGRESS" />);
    expect(screen.getByText('In progress')).toBeTruthy();
  });
  it('shows a dash for missing values', () => {
    render(<StatusBadge map={BILL_STATUS} value={null} />);
    expect(screen.getByText('—')).toBeTruthy();
  });
});

describe('DataTable', () => {
  const columns = [
    { key: 'n', header: 'Name', cell: (r: { id: string; name: string }) => r.name },
    { key: 'i', header: 'ID', cell: (r: { id: string; name: string }) => r.id },
  ];
  it('renders headers and rows', () => {
    render(<DataTable caption="People" columns={columns} rows={[{ id: '1', name: 'Anil' }]} getRowId={(r) => r.id} />);
    expect(screen.getByRole('table', { name: 'People' })).toBeTruthy();
    expect(screen.getByText('Name')).toBeTruthy();
    expect(screen.getByText('Anil')).toBeTruthy();
  });
  it('renders the empty state', () => {
    render(<DataTable columns={columns} rows={[]} getRowId={(r) => r.id} empty={{ title: 'No people yet' }} />);
    expect(screen.getByText('No people yet')).toBeTruthy();
  });
  it('renders an error state with retry', () => {
    render(<DataTable columns={columns} rows={undefined} getRowId={(r) => r.id} error={new Error('Boom')} onRetry={() => undefined} />);
    expect(screen.getByRole('alert').textContent).toContain('Boom');
    expect(screen.getByText('Try again')).toBeTruthy();
  });
});

describe('matchesQuery', () => {
  it('matches case-insensitively across fields and ignores empty queries', () => {
    expect(matchesQuery('tower', 'A-101', 'Tower A')).toBe(true);
    expect(matchesQuery('villa', 'A-101', 'Tower A')).toBe(false);
    expect(matchesQuery('  ', 'anything')).toBe(true);
    expect(matchesQuery('12', null, 1250)).toBe(true);
  });
});
