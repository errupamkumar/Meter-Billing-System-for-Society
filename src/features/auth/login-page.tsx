'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm, type Resolver } from 'react-hook-form';
import { isAxiosError } from 'axios';
import { ArrowLeft, BadgeIndianRupee, Gauge, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api/client';
import { isPortalRole, PORTAL_HOME, saveSession, useSession } from '@/lib/auth/session';
import { notify } from '@/lib/notify';
import { env } from '@/config/env';
import { site } from '@/config/site';
import { Button } from '@/components/ui/button';
import { Form, TextField } from '@/components/ui/form';
import { BrandGlyph, BrandMark } from '@/components/layout/brand';
import { Sparkline } from '@/components/shared/sparkline';
import type { LoginResponse } from '@/types/api';

type Values = { email: string; password: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sign-in validation without a schema library: two fields do not justify shipping zod (~160 KB) on
 * the first page every user opens. Same messages as before.
 */
export function validateLogin(values: Values): Partial<Record<keyof Values, string>> {
  const errors: Partial<Record<keyof Values, string>> = {};
  if (!EMAIL.test(values.email.trim())) errors.email = 'Enter a valid email address';
  if (!values.password) errors.password = 'Enter your password';
  return errors;
}

const resolver: Resolver<Values> = async (values) => {
  const errors = validateLogin(values);
  const keys = Object.keys(errors) as (keyof Values)[];
  if (keys.length === 0) return { values: { ...values, email: values.email.trim() }, errors: {} };
  return { values: {}, errors: Object.fromEntries(keys.map((k) => [k, { type: 'validate', message: errors[k] }])) };
};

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
  { label: 'Accountant', email: 'accountant@soca.com' },
  { label: 'Platform admin', email: 'super@platform.com' },
];

export function LoginPage() {
  const router = useRouter();
  const session = useSession();
  const [error, setError] = React.useState<string | null>(null);
  const form = useForm<Values>({ resolver, defaultValues: { email: '', password: '' } });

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
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <BrandPanel />

      <div className="relative flex flex-col px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between">
          <Link href="/" className="lg:hidden" aria-label={`${site.name} home`}>
            <BrandMark />
          </Link>
          <Link href="/" className="ml-auto inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] text-subtle transition-colors hover:bg-hover hover:text-foreground">
            <ArrowLeft className="size-4" strokeWidth={1.75} /> Back to home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px] animate-enter">
            <div className="rounded-2xl border bg-card p-6 shadow-float sm:p-8">
              <BrandGlyph size="lg" />
              <h1 className="mt-5 text-2xl leading-tight font-semibold tracking-tight">Sign in</h1>
              <p className="mt-1.5 text-sm text-subtle">Welcome back. Use the account your society office gave you.</p>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="mt-7 flex flex-col gap-4" noValidate>
                  <TextField<Values> name="email" label="Email" type="email" autoComplete="username" placeholder="you@society.com" />
                  <TextField<Values> name="password" label="Password" type="password" autoComplete="current-password" />
                  {error && (
                    <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">
                      {error}
                    </p>
                  )}
                  <Button type="submit" size="lg" loading={form.formState.isSubmitting} className="mt-2 w-full">
                    Sign in
                  </Button>
                </form>
              </Form>
              <p className="mt-4 text-center text-[13px] text-muted-foreground">Forgot your password? Ask your society office to reset it.</p>
            </div>

            {env.showDemoAccounts && (
              <div className="mt-5 rounded-2xl border border-dashed bg-card/60 p-4">
                <p className="text-xs text-muted-foreground">Demo accounts · password “password”</p>
                <ul className="mt-2 flex flex-col gap-0.5">
                  {DEMO_ACCOUNTS.map((a) => (
                    <li key={a.email}>
                      <button
                        type="button"
                        className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-hover"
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

        <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground lg:justify-start">
          {site.companyLogoUrl && <Image src={site.companyLogoUrl} alt={`${site.company} logo`} width={28} height={28} className="rounded-[4px]" />}
          <span>
            © {new Date().getFullYear()} {site.company}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Left panel on wide screens: brand, what the product does, and a glimpse of the dashboard. */
function BrandPanel() {
  const points = [
    { icon: Gauge, text: 'Readings on the round, flagged when unusual' },
    { icon: BadgeIndianRupee, text: 'Bills in your format, paid online or at the office' },
    { icon: ShieldCheck, text: 'Books that balance, for your society only' },
  ];
  return (
    <div className="relative hidden overflow-hidden bg-brand-deep text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
      <div aria-hidden className="absolute inset-0 bg-dots opacity-[0.18]" />
      <div aria-hidden className="absolute -right-32 -bottom-32 size-[420px] rounded-full bg-white/10 blur-3xl" />
      <Link href="/" className="relative inline-flex items-center gap-2.5 self-start" aria-label={`${site.name} home`}>
        <span className="flex size-9 items-center justify-center rounded-[9px] bg-white/15" aria-hidden>
          <Gauge className="size-5" strokeWidth={2} />
        </span>
        <span className="text-lg font-semibold tracking-tight">{site.name}</span>
      </Link>

      <div className="relative max-w-md">
        <h2 className="text-[34px] leading-[1.15] font-semibold tracking-tight">Your society’s billing, readings and accounts in one place.</h2>
        <ul className="mt-8 flex flex-col gap-4">
          {points.map((p) => (
            <li key={p.text} className="flex items-center gap-3 text-[15px] text-white/90">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/15" aria-hidden>
                <p.icon className="size-4" strokeWidth={1.75} />
              </span>
              {p.text}
            </li>
          ))}
        </ul>

        <div className="mt-10 w-72 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm" aria-hidden>
          <p className="text-xs text-white/80">Collected this month</p>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-xl font-semibold tabular">₹4,82,350</span>
            <span className="rounded-full bg-white/20 px-1.5 text-[11px] font-medium tabular">+12.4%</span>
          </div>
          <Sparkline values={[12, 18, 15, 22, 26, 24, 31, 35, 33, 41]} width={256} height={40} tone="inverse" className="mt-3 w-full" />
        </div>
      </div>

      <p className="relative text-xs text-white/75">{site.tagline}</p>
    </div>
  );
}
