'use client';

import * as React from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { isAxiosError } from 'axios';
import { api } from '@/lib/api/client';
import { isPortalRole, PORTAL_HOME, saveSession, useSession } from '@/lib/auth/session';
import { notify } from '@/lib/notify';
import { env } from '@/config/env';
import { site } from '@/config/site';
import { Button } from '@/components/ui/button';
import { Form, TextField } from '@/components/ui/form';
import { BrandMark } from '@/components/layout/brand';
import type { LoginResponse } from '@/types/api';

const schema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});
type Values = z.infer<typeof schema>;

/** Same messages and routing as v1, without the exclamation marks. */
function loginErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (!error.response) return 'Could not connect to the server. Check your network connection and that the backend is running.';
    const { status, data } = error.response;
    if (status === 401 || status === 403) return 'Invalid email or password.';
    if (data && typeof data === 'object' && 'message' in data && typeof data.message === 'string') return data.message;
    if (typeof data === 'string' && data.includes('Bad credentials')) return 'Invalid email or password.';
  }
  return 'An unexpected error occurred. Please try again.';
}

const DEMO_ACCOUNTS = [
  { label: 'Society admin', email: 'admin@soca.com' },
  { label: 'Staff', email: 'staff@soca.com' },
  { label: 'Resident', email: 'res1@soca.com' },
  { label: 'Platform admin', email: 'super@platform.com' },
];

export function LoginPage() {
  const router = useRouter();
  const session = useSession();
  const [error, setError] = React.useState<string | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  // Already signed in: go straight to the right portal.
  React.useEffect(() => {
    if (session) router.replace(PORTAL_HOME[session.role]);
  }, [session, router]);

  const onSubmit = async (values: Values) => {
    setError(null);
    try {
      const { data } = await api.post<LoginResponse>('/auth/login', values);
      const role = data.role?.toLowerCase();
      if (!data.token || !isPortalRole(role)) {
        setError('Sign-in succeeded but the account has no portal assigned. Contact your administrator.');
        return;
      }
      saveSession({
        token: data.token,
        userId: data.userId,
        name: data.name,
        email: data.email,
        role,
        societyId: data.societyId ?? null,
      });
      notify.success(`Signed in as ${data.name}`);
      router.replace(PORTAL_HOME[role]);
    } catch (e) {
      setError(loginErrorMessage(e));
    }
  };

  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-6 py-8 sm:px-12 lg:px-16">
        <BrandMark size="lg" />
        <div className="flex flex-1 items-center">
          <div className="w-full max-w-sm animate-enter">
            <h1 className="text-[28px] leading-[1.15] font-medium">Sign in</h1>
            <p className="mt-2 text-sm text-subtle">{site.tagline}</p>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="mt-8 flex flex-col gap-4" noValidate>
                <TextField<Values> name="email" label="Email" type="email" autoComplete="username" placeholder="you@society.com" />
                <TextField<Values> name="password" label="Password" type="password" autoComplete="current-password" />
                {error && (
                  <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">
                    {error}
                  </p>
                )}
                <Button type="submit" size="lg" loading={form.formState.isSubmitting} className="mt-2 w-full">
                  Sign in
                </Button>
              </form>
            </Form>
            <p className="mt-4 text-[13px] text-muted-foreground">Forgot your password? Ask your society office to reset it.</p>

            {env.showDemoAccounts && (
              <div className="mt-10 rounded-lg border bg-card p-4">
                <p className="text-xs text-muted-foreground">Demo accounts · password “password”</p>
                <ul className="mt-2 flex flex-col gap-1">
                  {DEMO_ACCOUNTS.map((a) => (
                    <li key={a.email}>
                      <button
                        type="button"
                        className="flex w-full items-center justify-between gap-3 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-hover"
                        onClick={() => {
                          form.setValue('email', a.email, { shouldValidate: true });
                          form.setValue('password', 'password', { shouldValidate: true });
                        }}
                      >
                        <span className="text-subtle">{a.label}</span>
                        <span className="font-mono text-xs text-foreground">{a.email}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {site.companyLogoUrl && <Image src={site.companyLogoUrl} alt={`${site.company} logo`} width={28} height={28} className="rounded-[4px]" />}
          <span>
            © {new Date().getFullYear()} {site.company}
          </span>
        </div>
      </div>

      <ProductPreview />
    </div>
  );
}

/** Code-built product moment: a resident's bill and account summary, as the app shows it. */
function ProductPreview() {
  const rows = [
    ['Maintenance charge (flats)', '1,250 sq.ft. × ₹2.50', '₹3,125.00'],
    ['Electricity consumption', '205 kWh × ₹8.50', '₹1,742.50'],
    ['Sinking fund', '1,250 sq.ft. × ₹0.50', '₹625.00'],
    ['Water charges', 'Fixed', '₹300.00'],
    ['CGST + SGST', '9% + 9% on taxable', '₹562.50'],
  ];
  return (
    <div className="relative hidden overflow-hidden border-l bg-raised lg:flex lg:items-center lg:justify-center">
      <div className="w-full max-w-[520px] px-10">
        <p className="mb-4 text-[13px] text-subtle">What residents see</p>
        <div className="rounded-xl border bg-card shadow-float">
          <div className="flex items-start justify-between border-b px-6 py-5">
            <div>
              <p className="text-xs text-muted-foreground">Ashiana Greens · Tower A · A-101</p>
              <p className="mt-1 text-[15px] font-medium">October 2026 bill</p>
            </div>
            <span className="rounded-[5px] border bg-raised/60 px-1.5 py-0.5 font-mono text-[12px] text-subtle">ARG/26-27/A-101-0001</span>
          </div>
          <div className="px-6 py-4">
            {rows.map(([label, basis, amount]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 py-1.5 text-[13px]">
                <span className="text-foreground">
                  {label}
                  <span className="ml-2 text-xs text-muted-foreground">{basis}</span>
                </span>
                <span className="tabular text-subtle">{amount}</span>
              </div>
            ))}
          </div>
          <div className="flex items-end justify-between border-t px-6 py-5">
            <div>
              <p className="text-xs text-muted-foreground">Amount due by 11 Dec 2026</p>
              <p className="mt-1 text-[28px] leading-8 font-medium tabular">₹6,355.00</p>
            </div>
            <span className="inline-flex h-[22px] items-center gap-1.5 rounded-[11px] border px-2 text-xs font-medium text-subtle">
              <span className="size-1.5 rounded-full bg-success" /> Paid
            </span>
          </div>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Readings, GST and the ledger update the moment staff record them.</p>
      </div>
    </div>
  );
}
