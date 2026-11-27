'use client';

/**
 * Integrations. Changes from v1 (docs/MIGRATION.md): API keys use the real backend
 * (/api/admin/api-keys) instead of an in-browser mock list; the Salesforce form uses the backend's
 * field names (clientId/clientSecret), which v1 sent as apiKey/apiSecret so saving always failed;
 * placeholder "custom integration" rows are removed; API docs link to the generated OpenAPI UI.
 */
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Copy, ExternalLink, KeyRound, Plus, RefreshCw, Trash, Wand } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SwitchField, TextField } from '@/components/ui/form';
import { Badge, Label } from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/shared/data-table';
import { ConfirmDialog, FormDialog } from '@/components/shared/dialogs';
import { IdTag, PageHeader, Section } from '@/components/shared/page';
import { apiOrigin } from '@/config/env';
import { api } from '@/lib/api/client';
import { getErrorMessage, getStatus } from '@/lib/api/errors';
import { formatDate, formatDateTime } from '@/lib/format';
import { notify } from '@/lib/notify';
import { keys, useAppMutation } from '@/lib/query';
import type { ApiKey, CreatedApiKey, SalesforceConfig } from '@/types/api';

const DEFAULT_SCOPES = ['read:all', 'write:all']; // same default scopes as v1

const integrationsApi = {
  keys: async () => (await api.get<ApiKey[]>('/admin/api-keys')).data,
  createKey: async (name: string) => (await api.post<CreatedApiKey>('/admin/api-keys', { name, scopes: DEFAULT_SCOPES })).data,
  revokeKey: async (id: string) => {
    await api.delete(`/admin/api-keys/${id}`);
  },
  salesforce: async (): Promise<SalesforceConfig | null> => {
    try {
      return (await api.get<SalesforceConfig>('/integrations/salesforce/config')).data;
    } catch (e) {
      if (getStatus(e) === 404) return null; // not configured yet
      throw e;
    }
  },
  saveSalesforce: async (c: SalesforceConfig) => (await api.post<SalesforceConfig>('/integrations/salesforce/config', c)).data,
  testSalesforce: async (c?: SalesforceConfig) => (await api.post<unknown>('/integrations/salesforce/test-connection', c)).data,
  syncSalesforce: async () => (await api.post<{ message?: string }>('/integrations/salesforce/sync')).data,
};

const sfSchema = z.object({
  clientId: z.string().trim().min(1, 'Client ID (consumer key) is required'),
  clientSecret: z.string().trim().min(1, 'Client secret (consumer secret) is required'),
  instanceUrl: z.string().trim().url('Enter the instance URL, e.g. https://yourdomain.my.salesforce.com'),
  isEnabled: z.boolean(),
});
type SfValues = z.infer<typeof sfSchema>;

function copy(text: string) {
  navigator.clipboard.writeText(text).then(
    () => notify.success('Copied to clipboard'),
    () => notify.error('Could not copy', 'Select the key and copy it manually.'),
  );
}

export function IntegrationsPage() {
  const apiKeys = useQuery({ queryKey: keys.integrations.apiKeys, queryFn: integrationsApi.keys });
  const sf = useQuery({ queryKey: keys.integrations.salesforce, queryFn: integrationsApi.salesforce });
  const [keyName, setKeyName] = React.useState('');
  const [newKey, setNewKey] = React.useState<string | null>(null);
  const [revoking, setRevoking] = React.useState<ApiKey | null>(null);
  const [sfOpen, setSfOpen] = React.useState(false);
  const [testing, setTesting] = React.useState(false);
  const sfForm = useForm<SfValues>({ resolver: zodResolver(sfSchema) });

  const createKey = useAppMutation({
    mutationFn: integrationsApi.createKey,
    success: 'API key created',
    successDescription: 'Copy it now. It will not be shown again.',
    error: 'Could not create the API key',
    invalidate: [keys.integrations.apiKeys],
    onSuccess: (d) => {
      setNewKey(d.fullApiKey);
      setKeyName('');
    },
  });
  const revokeKey = useAppMutation({ mutationFn: integrationsApi.revokeKey, success: 'API key revoked', error: 'Could not revoke the key', invalidate: [keys.integrations.apiKeys], onSuccess: () => setRevoking(null) });
  const saveSf = useAppMutation({ mutationFn: integrationsApi.saveSalesforce, success: 'Salesforce settings saved', error: 'Could not save Salesforce settings', invalidate: [keys.integrations.salesforce], onSuccess: () => setSfOpen(false) });
  const syncSf = useAppMutation({ mutationFn: integrationsApi.syncSalesforce, success: 'Salesforce sync started', successDescription: (d) => d?.message, error: 'Salesforce sync failed' });

  const test = async (config?: SalesforceConfig) => {
    setTesting(true);
    try {
      const res = await integrationsApi.testSalesforce(config);
      notify.success('Salesforce connection works', typeof res === 'string' ? res : undefined);
      void sf.refetch();
    } catch (e) {
      notify.error('Salesforce connection failed', getErrorMessage(e, 'Connection test failed.'));
    } finally {
      setTesting(false);
    }
  };

  const openSf = () => {
    sfForm.reset({ clientId: sf.data?.clientId ?? '', clientSecret: sf.data?.clientSecret ?? '', instanceUrl: sf.data?.instanceUrl ?? '', isEnabled: sf.data?.isEnabled ?? false });
    setSfOpen(true);
  };

  const keyColumns: Column<ApiKey>[] = [
    { key: 'name', header: 'Name', cell: (k) => <span className="font-medium">{k.name}</span> },
    { key: 'prefix', header: 'Key', cell: (k) => <IdTag>{k.keyPrefix}…</IdTag> },
    { key: 'scopes', header: 'Scopes', cell: (k) => <span className="font-mono text-xs text-subtle">{k.scopes.join(' ')}</span> },
    { key: 'created', header: 'Created', cell: (k) => formatDate(k.createdAt) },
    { key: 'used', header: 'Last used', cell: (k) => (k.lastUsedAt ? formatDateTime(k.lastUsedAt) : <span className="text-muted-foreground">Never</span>) },
    { key: 'status', header: 'Status', cell: (k) => <Badge tone={k.active ? 'success' : 'neutral'}>{k.active ? 'Active' : 'Revoked'}</Badge> },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (k) =>
        k.active ? (
          <Button size="sm" variant="destructive-ghost" onClick={() => setRevoking(k)}>
            <Trash /> Revoke
          </Button>
        ) : null,
    },
  ];

  const sfConnected = !!sf.data?.isEnabled;
  return (
    <>
      <PageHeader title="Integrations" description="Programmatic access with API keys, and connections to other business systems." />
      <div className="flex flex-col gap-6">
        <Section title="API keys" description="External systems send a key in the X-API-Key header. Treat keys like passwords." flush>
          <form
            className="flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              if (keyName.trim().length < 3) {
                notify.error('Name the key', 'Use at least 3 characters, e.g. “Accounting export”.');
                return;
              }
              createKey.mutate(keyName.trim());
            }}
          >
            <div className="flex flex-1 flex-col gap-1.5">
              <Label htmlFor="key-name">New key name</Label>
              <Input id="key-name" value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="Accounting system" maxLength={100} />
            </div>
            <Button type="submit" loading={createKey.isPending}>
              {!createKey.isPending && <Plus />} Create key
            </Button>
          </form>
          {newKey && (
            <div className="border-b bg-primary-soft px-5 py-4">
              <p className="text-[13px] font-medium">Your new API key</p>
              <p className="text-xs text-subtle">Copy it now. For security it will not be shown again.</p>
              <div className="mt-2 flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded-md border bg-card px-3 py-2 font-mono text-[13px]">{newKey}</code>
                <Button variant="secondary" size="sm" onClick={() => copy(newKey)}>
                  <Copy /> Copy
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setNewKey(null)}>
                  Done
                </Button>
              </div>
            </div>
          )}
          <DataTable caption="API keys" columns={keyColumns} rows={apiKeys.data} getRowId={(k) => k.id} loading={apiKeys.isLoading} error={apiKeys.error} onRetry={apiKeys.refetch} empty={{ icon: KeyRound, title: 'No API keys yet' }} />
        </Section>

        <Section title="Business systems">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="flex flex-col rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Salesforce CRM</p>
                <Badge tone={sfConnected ? 'success' : 'neutral'}>{sfConnected ? 'Connected' : sf.data ? 'Disabled' : 'Not connected'}</Badge>
              </div>
              <p className="mt-1 flex-1 text-[13px] text-subtle">Keep resident records in sync with Salesforce.</p>
              {sf.data?.lastValidatedAt && <p className="mt-2 text-xs text-muted-foreground">Last validated {formatDateTime(sf.data.lastValidatedAt)}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={openSf}>
                  {sf.data ? 'Configure' : 'Connect'}
                </Button>
                {sf.data && (
                  <>
                    <Button size="sm" variant="ghost" onClick={() => void test()} loading={testing}>
                      {!testing && <Wand />} Test
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => syncSf.mutate()} loading={syncSf.isPending} disabled={!sfConnected}>
                      {!syncSf.isPending && <RefreshCw />} Sync
                    </Button>
                  </>
                )}
              </div>
            </div>
            {[
              { name: 'SAP S/4HANA', text: 'Financial accounting.' },
              { name: 'QuickBooks Online', text: 'Billing data for your accountant.' },
            ].map((c) => (
              <div key={c.name} className="flex flex-col rounded-lg border p-4">
                <p className="text-sm font-medium">{c.name}</p>
                <p className="mt-1 flex-1 text-[13px] text-subtle">{c.text}</p>
                <p className="mt-4 text-xs text-muted-foreground">Not available yet. Use an API key for a custom integration.</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="API documentation" description="Every endpoint, request and response, generated from the backend.">
          <Button variant="secondary" asChild>
            <a href={`${apiOrigin}/swagger-ui.html`} target="_blank" rel="noreferrer">
              <ExternalLink /> Open API reference
            </a>
          </Button>
        </Section>
      </div>

      <FormDialog open={sfOpen} onOpenChange={setSfOpen} title="Salesforce connection" description="From your Salesforce connected app." form={sfForm} onSubmit={(v) => saveSf.mutate(v)} submitLabel="Save connection" pending={saveSf.isPending}>
        <TextField<SfValues> name="clientId" label="Client ID (consumer key)" required autoComplete="off" />
        <TextField<SfValues> name="clientSecret" label="Client secret (consumer secret)" type="password" required autoComplete="new-password" />
        <TextField<SfValues> name="instanceUrl" label="Instance URL" required placeholder="https://yourdomain.my.salesforce.com" />
        <SwitchField<SfValues> name="isEnabled" label="Enable sync" description="Allow MeterMaestro to push data to Salesforce" />
        <Button type="button" variant="ghost" size="sm" className="self-start" loading={testing} onClick={() => void sfForm.handleSubmit((v) => test(v))()}>
          {!testing && <Wand />} Test these details
        </Button>
      </FormDialog>

      <ConfirmDialog
        open={!!revoking}
        onOpenChange={(o) => !o && setRevoking(null)}
        title={`Revoke “${revoking?.name ?? ''}”?`}
        description="Systems using this key lose access immediately. This cannot be undone."
        confirmLabel="Revoke key"
        pending={revokeKey.isPending}
        onConfirm={() => revoking && revokeKey.mutate(revoking.id)}
      />
    </>
  );
}
