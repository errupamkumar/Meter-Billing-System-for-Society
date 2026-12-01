import Link from 'next/link';
import { BrandGlyph } from '@/components/layout/brand';

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-dots px-6 text-center">
      <BrandGlyph size="lg" />
      <p className="mt-2 font-mono text-xs text-muted-foreground">404</p>
      <h1 className="text-[22px] font-semibold">This page does not exist</h1>
      <p className="text-sm text-subtle">Check the address, or go back to the start.</p>
      <div className="mt-2 flex items-center gap-4 text-sm">
        <Link href="/" className="text-primary hover:underline">
          Home
        </Link>
        <Link href="/login" className="text-primary hover:underline">
          Sign in
        </Link>
      </div>
    </div>
  );
}
