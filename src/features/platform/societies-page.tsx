'use client';

/**
 * Platform super-admin: list and onboard societies. The backend (POST/GET /api/platform/societies)
 * existed in v1 without any UI; this page is the reference example of adding a module
 * (see docs/ARCHITECTURE.md, "Adding a feature").
 */
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Globe, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/form';
import { DataTable, type Column } from '@/components/shared/data-table';
import { FormDialog } from '@/components/shared/dialogs';
import { EmptyState, IdTag, PageHeader, Section } from '@/components/shared/page';
import { api } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';
import { keys, useAppMutation } from '@/lib/query';
import type { OnboardSocietyRequest, Society } from '@/types/api';

const platformApi = {
  list: async () => (await api.get<Society[]>('/platform/societies')).data,
  onboard: async (b: OnboardSocietyRequest) => (await api.post<Record<string, unknown>>('/platform/societies', b)).data,
};

const schema = z.object({
  societyName: z.string().trim().min(1, 'Society name is required'),
  address: z.string().optional(),
  state: z.string().optional(),
  stateCode: z.string().optional(),
  companyName: z.string().trim().min(1, 'Company name is required'),
  gstin: z.string().optional(),
  pan: z.string().optional(),
  regnNo: z.string().optional(),
  adminName: z.string().trim().min(1, 'Admin name is required'),
  adminEmail: z.string().trim().email('Enter a valid email'),
  adminPassword: z.string().min(6, 'Use at least 6 characters'),
});
type Values = z.infer<typeof schema>;
const blank: Values = { societyName: '', address: '', state: '', stateCode: '', companyName: '', gstin: '', pan: '', regnNo: '', adminName: '', adminEmail: '', adminPassword: '' };

export function SocietiesPage() {
  const session = useSession();
  const isSuper = session?.accountRole === 'SUPER_ADMIN';
  const societies = useQuery({ queryKey: keys.societies, queryFn: platformApi.list, enabled: isSuper });
  const [open, setOpen] = React.useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: blank });
  const onboard = useAppMutation({
    mutationFn: platformApi.onboard,
    success: (_d, v) => `${v.societyName} onboarded`,
    successDescription: (_d, v) => `${v.adminEmail} can now sign in.`,
    error: 'Could not onboard the society',
    invalidate: [keys.societies, keys.dashboard.admin],
    onSuccess: () => setOpen(false),
  });

  if (!isSuper) {
    return (
      <>
        <PageHeader title="Societies" />
        <Section>
          <EmptyState icon={Globe} title="Platform administrators only" description="Sign in as the platform admin to onboard societies." />
        </Section>
      </>
    );
  }

  const columns: Column<Society>[] = [
    { key: 'name', header: 'Society', cell: (s) => <span className="font-medium">{s.name}</span> },
    { key: 'state', header: 'State', cell: (s) => s.state ?? '—' },
    { key: 'id', header: 'Tenant ID', cell: (s) => <IdTag>{s.id}</IdTag> },
  ];

  return (
    <>
      <PageHeader
        title="Societies"
        description="Each society is a separate tenant with its own company, admin and data."
        actions={
          <Button onClick={() => { form.reset(blank); setOpen(true); }}>
            <Plus /> Onboard society
          </Button>
        }
      />
      <Section flush>
        <DataTable caption="Societies" columns={columns} rows={societies.data} getRowId={(s) => s.id} loading={societies.isLoading} error={societies.error} onRetry={societies.refetch} empty={{ icon: Globe, title: 'No societies yet' }} />
      </Section>

      <FormDialog open={open} onOpenChange={setOpen} title="Onboard a society" description="Creates the society, its billing company and its first administrator." form={form} onSubmit={(v) => onboard.mutate(v)} submitLabel="Onboard society" pending={onboard.isPending} size="lg">
        <p className="text-xs text-muted-foreground">Society</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField<Values> name="societyName" label="Society name" required placeholder="Green Valley" />
          <TextField<Values> name="address" label="Address" />
          <TextField<Values> name="state" label="State" placeholder="Karnataka" />
          <TextField<Values> name="stateCode" label="State code" placeholder="29" />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Billing company</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField<Values> name="companyName" label="Company name" required />
          <TextField<Values> name="gstin" label="GSTIN" />
          <TextField<Values> name="pan" label="PAN" />
          <TextField<Values> name="regnNo" label="Registration number" />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">First administrator</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField<Values> name="adminName" label="Name" required />
          <TextField<Values> name="adminEmail" label="Email" type="email" required />
          <TextField<Values> name="adminPassword" label="Password" type="password" required autoComplete="new-password" />
        </div>
      </FormDialog>
    </>
  );
}
