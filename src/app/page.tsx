import type { Metadata } from 'next';
import { site } from '@/config/site';
import { LandingPage } from '@/features/landing/landing-page';

export const metadata: Metadata = {
  title: { absolute: `${site.name} · Society billing, readings and accounts` },
  description: `${site.name} runs housing society meter readings, maintenance billing, collections and accounts, with portals for the office, staff, treasurer and residents.`,
};

/** Public landing page. Sign-in lives at /login. */
export default function Home() {
  return <LandingPage />;
}
