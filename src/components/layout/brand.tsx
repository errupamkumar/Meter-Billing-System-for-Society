import { Gauge } from 'lucide-react';
import { site } from '@/config/site';
import { cn } from '@/lib/utils';

/** Wordmark plus a flat one-colour glyph. */
export function BrandMark({ className, size = 'md' }: { className?: string; size?: 'md' | 'lg' }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'flex items-center justify-center rounded-[6px] bg-primary text-primary-foreground',
          size === 'lg' ? 'size-8' : 'size-6',
        )}
        aria-hidden
      >
        <Gauge className={size === 'lg' ? 'size-[18px]' : 'size-[14px]'} strokeWidth={2} />
      </span>
      <span className={cn('font-medium text-foreground', size === 'lg' ? 'text-lg' : 'text-[16px]')}>{site.name}</span>
    </span>
  );
}
