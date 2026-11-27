import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="font-mono text-xs text-muted-foreground">404</p>
      <h1 className="text-[22px] font-medium">This page does not exist</h1>
      <p className="text-sm text-subtle">Check the address, or go back to the start.</p>
      <Link href="/" className="mt-2 text-sm text-primary hover:underline">
        Go to sign in
      </Link>
    </div>
  );
}
