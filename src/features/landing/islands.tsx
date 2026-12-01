'use client';

/**
 * The only interactive bits of the (server-rendered) landing page: the theme toggle and the
 * session-aware call to action. Kept tiny so the landing page ships almost no JavaScript.
 */
import Link from 'next/link';
import { ArrowRight, LayoutDashboard, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/components/layout/theme';
import { PORTAL_HOME, useSession } from '@/lib/auth/session';

export function ThemeToggleButton() {
  const { theme, setTheme } = useTheme();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
    >
      {theme === 'dark' ? <Sun strokeWidth={1.75} /> : <Moon strokeWidth={1.75} />}
    </Button>
  );
}

/** "Sign in" for visitors; "Open your dashboard" for someone already signed in. */
export function AuthCta({ size = 'md', label = 'Sign in', arrow = false }: { size?: 'md' | 'lg'; label?: string; arrow?: boolean }) {
  const session = useSession();
  if (session) {
    return (
      <Button asChild size={size}>
        <Link href={PORTAL_HOME[session.role]}>
          <LayoutDashboard strokeWidth={1.75} /> Open your dashboard
        </Link>
      </Button>
    );
  }
  return (
    <Button asChild size={size}>
      <Link href="/login">
        {label}
        {arrow && <ArrowRight strokeWidth={1.75} />}
      </Link>
    </Button>
  );
}
