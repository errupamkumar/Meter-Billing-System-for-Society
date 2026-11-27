'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { DefinitionList, ErrorState, IdTag, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { ACCOUNT_STATUS, StatusBadge } from '@/components/shared/status';
import { formatNumber, humanize } from '@/lib/format';
import type { AccountStatus } from '@/types/api';
import { useResident } from './api';

export function ResidentDetailPage() {
  const { residentId } = useParams<{ residentId: string }>();
  const { data: r, isLoading, error, refetch } = useResident(residentId);
  const back = { href: '/admin/residents', label: 'Residents' };

  if (isLoading) {
    return (
      <>
        <PageHeader title="Resident" back={back} />
        <Section>
          <LoadingRows rows={6} />
        </Section>
      </>
    );
  }
  if (error || !r) {
    return (
      <>
        <PageHeader title="Resident" back={back} />
        <Section>
          <ErrorState error={error} title="Could not load this resident" onRetry={refetch} />
        </Section>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={r.name}
        description={r.email}
        back={back}
        actions={
          <Button variant="secondary" asChild>
            <Link href="/admin/users">Edit account</Link>
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Section title="Account">
          <DefinitionList
            columns={1}
            items={[
              { label: 'Status', value: <StatusBadge map={ACCOUNT_STATUS} value={r.status as AccountStatus} /> },
              { label: 'Role', value: humanize(r.role) },
              { label: 'User ID', value: <IdTag>{r.userId}</IdTag> },
            ]}
          />
        </Section>
        <Section title="Residence">
          {r.unitId ? (
            <DefinitionList
              items={[
                { label: 'Unit', value: r.unitNumber },
                { label: 'Relationship', value: humanize(r.relationshipType) },
                { label: 'Area', value: `${formatNumber(r.areaSqFt)} sq.ft.` },
                { label: 'Building', value: r.buildingType ? `${r.buildingName} (${r.buildingType})` : r.buildingName },
                { label: 'Complex', value: r.complexName },
                { label: 'State', value: r.complexState ? `${r.complexState}${r.complexStateCode ? ` (${r.complexStateCode})` : ''}` : '—' },
                { label: 'Address', value: r.complexAddress },
                { label: 'Billing company', value: r.companyName },
              ]}
            />
          ) : (
            <p className="text-sm text-subtle">This resident is not assigned to a unit. Assign one from the Units page.</p>
          )}
        </Section>
      </div>
    </>
  );
}
