'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/primitives';
import { Switch } from '@/components/ui/toggles';
import { LoadingRows, PageHeader, Section } from '@/components/shared/page';
import type { FeatureKey, SocietyBranding } from '@/types/api';
import { FEATURE_LABELS, useBranding, useFeatures, useSaveBranding, useSetFeature } from './api';

function ColorInput({ id, label, value, fallback, onChange }: { id: string; label: string; value?: string | null; fallback: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={value || fallback}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-11 shrink-0 cursor-pointer rounded-md border border-input bg-card p-1"
        />
        <Input id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={fallback} className="font-mono" />
      </div>
    </div>
  );
}

export function SocietyConfigPage() {
  const features = useFeatures();
  const branding = useBranding();
  const setFeature = useSetFeature();
  const saveBranding = useSaveBranding();

  return (
    <>
      <PageHeader title="Society" description="Turn modules on or off for everyone in your society and set its display branding." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Section title="Modules" description="A disabled module disappears from every portal’s navigation." flush>
          {features.isLoading || !features.data ? (
            <LoadingRows rows={7} />
          ) : (
            <ul className="divide-y">
              {(Object.keys(FEATURE_LABELS) as FeatureKey[]).map((key) => (
                <li key={key} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div>
                    <Label htmlFor={`feature-${key}`} className="text-sm">
                      {FEATURE_LABELS[key].label}
                    </Label>
                    <p className="text-xs text-muted-foreground">{FEATURE_LABELS[key].description}</p>
                  </div>
                  <Switch
                    id={`feature-${key}`}
                    checked={features.data[key] !== false}
                    disabled={setFeature.isPending}
                    onCheckedChange={(enabled) => setFeature.mutate({ key, enabled })}
                  />
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Branding" description="Display name, logo and colours saved for your society.">
          {branding.isLoading ? (
            <LoadingRows rows={4} className="p-0" />
          ) : (
            <BrandingForm
              key={JSON.stringify(branding.data ?? {})}
              initial={branding.data ?? {}}
              saving={saveBranding.isPending}
              onSave={(b) => saveBranding.mutate(b)}
            />
          )}
        </Section>
      </div>
    </>
  );
}

function BrandingForm({ initial, saving, onSave }: { initial: SocietyBranding; saving: boolean; onSave: (b: SocietyBranding) => void }) {
  const [form, setForm] = React.useState<SocietyBranding>(initial);
  const set = (k: keyof SocietyBranding) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  return (
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                onSave(form);
              }}
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="b-name">Display name</Label>
                <Input id="b-name" value={form.displayName ?? ''} onChange={(e) => set('displayName')(e.target.value)} placeholder="Ashiana Greens" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="b-logo">Logo URL</Label>
                <Input id="b-logo" value={form.logoUrl ?? ''} onChange={(e) => set('logoUrl')(e.target.value)} placeholder="https://" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <ColorInput id="b-primary" label="Primary colour" value={form.primaryColor} fallback="#009688" onChange={set('primaryColor')} />
                <ColorInput id="b-accent" label="Accent colour" value={form.accentColor} fallback="#E3F2FD" onChange={set('accentColor')} />
              </div>
              <Button type="submit" className="self-start" loading={saving}>
                Save branding
              </Button>
            </form>
  );
}
