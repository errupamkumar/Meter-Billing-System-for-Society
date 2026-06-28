'use client';

import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { SlidersHorizontal, Loader2, Palette } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { FeatureKey, FeatureMap } from '@/types/modules';

const FEATURE_LABELS: Record<FeatureKey, string> = {
  BILLING: 'Billing & Ledger',
  METER_READINGS: 'Meter Readings',
  PAYMENTS: 'Payments',
  NOTIFICATIONS: 'Notifications & Broadcast',
  SUPPORT: 'Support Tickets',
  BOOKINGS: 'Amenity Bookings',
  SOCIAL: 'Community Channels',
};

interface Branding {
  displayName?: string;
  logoUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
}

export default function SocietyConfigPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: features, isLoading: loadingFeatures } = useQuery<FeatureMap>({
    queryKey: ['societyFeatures'],
    queryFn: async () => (await api.get<FeatureMap>('/society/features')).data,
  });

  const { data: branding, isLoading: loadingBranding } = useQuery<Branding | null>({
    queryKey: ['societyBranding'],
    queryFn: async () => (await api.get<Branding>('/society/branding')).data ?? null,
  });

  const [form, setForm] = useState<Branding>({});
  useEffect(() => {
    if (branding) setForm(branding);
  }, [branding]);

  const toggleFeature = useMutation({
    mutationFn: async ({ key, enabled }: { key: FeatureKey; enabled: boolean }) =>
      (await api.put(`/society/features/${key}?enabled=${enabled}`)).data,
    onSuccess: () => {
      // Refresh both this screen and the live nav (which reads the same query).
      queryClient.invalidateQueries({ queryKey: ['societyFeatures'] });
    },
    onError: (e: any) => toast({ title: 'Could not update', description: e?.response?.data?.message ?? e.message, variant: 'destructive' }),
  });

  const saveBranding = useMutation({
    mutationFn: async () => (await api.put('/society/branding', form)).data,
    onSuccess: () => {
      toast({ title: 'Branding saved' });
      queryClient.invalidateQueries({ queryKey: ['societyBranding'] });
    },
    onError: (e: any) => toast({ title: 'Could not save branding', description: e?.response?.data?.message ?? e.message, variant: 'destructive' }),
  });

  const set = (k: keyof Branding) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <SlidersHorizontal className="h-7 w-7" /> Society Configuration
      </h1>
      <p className="text-muted-foreground">Enable or disable modules and customize your society&apos;s branding.</p>

      <Card>
        <CardHeader>
          <CardTitle>Modules</CardTitle>
          <CardDescription>Turn features on or off. Disabled modules disappear from navigation for everyone in your society.</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingFeatures || !features ? (
            <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          ) : (
            <div className="divide-y">
              {(Object.keys(FEATURE_LABELS) as FeatureKey[]).map((key) => (
                <div key={key} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium">{FEATURE_LABELS[key]}</p>
                    <p className="text-xs text-muted-foreground">{key}</p>
                  </div>
                  <Switch
                    checked={features[key] !== false}
                    disabled={toggleFeature.isPending}
                    onCheckedChange={(checked) => toggleFeature.mutate({ key, enabled: checked })}
                  />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Palette className="h-5 w-5" /> Branding</CardTitle>
          <CardDescription>Your society&apos;s display name, logo and theme colors.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loadingBranding ? (
            <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Display Name</Label>
                  <Input value={form.displayName ?? ''} onChange={set('displayName')} placeholder="Ashiana Greens" />
                </div>
                <div className="space-y-2">
                  <Label>Logo URL</Label>
                  <Input value={form.logoUrl ?? ''} onChange={set('logoUrl')} placeholder="https://…/logo.png" />
                </div>
                <div className="space-y-2">
                  <Label>Primary Color</Label>
                  <div className="flex gap-2 items-center">
                    <Input type="color" className="w-14 p-1 h-10" value={form.primaryColor ?? '#009688'} onChange={set('primaryColor')} />
                    <Input value={form.primaryColor ?? ''} onChange={set('primaryColor')} placeholder="#009688" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Accent Color</Label>
                  <div className="flex gap-2 items-center">
                    <Input type="color" className="w-14 p-1 h-10" value={form.accentColor ?? '#E3F2FD'} onChange={set('accentColor')} />
                    <Input value={form.accentColor ?? ''} onChange={set('accentColor')} placeholder="#E3F2FD" />
                  </div>
                </div>
              </div>
              <Button onClick={() => saveBranding.mutate()} disabled={saveBranding.isPending}>
                {saveBranding.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save Branding
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
