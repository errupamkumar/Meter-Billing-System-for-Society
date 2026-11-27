'use client';

import * as React from 'react';
import Link from 'next/link';
import { UserRound } from 'lucide-react';
import { DataTable, matchesQuery, SearchInput, Toolbar, type Column } from '@/components/shared/data-table';
import { PageHeader, Section } from '@/components/shared/page';
import { ACCOUNT_STATUS, StatusBadge } from '@/components/shared/status';
import { humanize } from '@/lib/format';
import type { AccountStatus, ResidentDetail } from '@/types/api';
import { useResidents } from './api';

export function ResidentsPage() {
  const residents = useResidents();
  const [query, setQuery] = React.useState('');
  const rows = (residents.data ?? []).filter((r) => matchesQuery(query, r.name, r.email, r.unitNumber, r.buildingName, r.complexName));

  const columns: Column<ResidentDetail>[] = [
    {
      key: 'name',
      header: 'Resident',
      cell: (r) => (
        <Link href={`/admin/residents/${r.userId}`} className="font-medium hover:underline">
          {r.name}
        </Link>
      ),
    },
    { key: 'email', header: 'Email', cell: (r) => <span className="text-subtle">{r.email}</span> },
    { key: 'unit', header: 'Unit', cell: (r) => r.unitNumber || <span className="text-muted-foreground">Not assigned</span> },
    { key: 'relationship', header: 'Relationship', cell: (r) => humanize(r.relationshipType) },
    { key: 'building', header: 'Building', cell: (r) => r.buildingName || '—' },
    { key: 'complex', header: 'Complex', cell: (r) => <span className="text-subtle">{r.complexName || '—'}</span> },
    { key: 'status', header: 'Status', cell: (r) => <StatusBadge map={ACCOUNT_STATUS} value={r.status as AccountStatus} /> },
  ];

  return (
    <>
      <PageHeader title="Residents" description="Everyone with a resident account, with the unit they are assigned to." />
      <Section flush>
        <Toolbar>
          <SearchInput value={query} onChange={setQuery} placeholder="Search by name, email, unit or building" />
          <span className="text-[13px] text-muted-foreground sm:ml-auto tabular">{rows.length} residents</span>
        </Toolbar>
        <DataTable
          caption="Residents"
          columns={columns}
          rows={rows}
          getRowId={(r) => r.userId}
          loading={residents.isLoading}
          error={residents.error}
          onRetry={residents.refetch}
          empty={{ icon: UserRound, title: query ? 'No residents match your search' : 'No residents yet' }}
        />
      </Section>
    </>
  );
}
