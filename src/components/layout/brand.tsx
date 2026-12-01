import { Gauge } from 'lucide-react';
import { site } from '@/config/site';
import { cn } from '@/lib/utils';

/** The product glyph: a meter dial on the brand teal gradient. */
export function BrandGlyph({ className, size = 'md' }: { className?: string; size?: 'md' | 'lg' }) {
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-[9px] bg-brand-deep text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_2px_6px_-1px_rgb(15_118_110/0.45)]',
        size === 'lg' ? 'size-9' : 'size-8',
        className,
      )}
      aria-hidden
    >
      <Gauge className={size === 'lg' ? 'size-5' : 'size-[18px]'} strokeWidth={2} />
    </span>
  );
}

/** Wordmark plus glyph. */
export function BrandMark({ className, size = 'md' }: { className?: string; size?: 'md' | 'lg' }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <BrandGlyph size={size} />
      <span className={cn('font-semibold tracking-tight text-foreground', size === 'lg' ? 'text-lg' : 'text-[16px]')}>{site.name}</span>
    </span>
  );
}
