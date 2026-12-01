'use client';

/**
 * Small presentational primitives: Label, Card, Badge, Separator, Skeleton, Table.
 * Grouped in one module because each is a thin styled wrapper.
 */
import * as React from 'react';
import { Label as LabelPrimitive, Separator as SeparatorPrimitive } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// ---------------------------------------------------------------- Label
export function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn('text-[13px] font-medium leading-5 text-foreground peer-disabled:opacity-60', className)}
      {...props}
    />
  );
}

// ---------------------------------------------------------------- Card
export function Card({ className, ...props }: React.ComponentProps<'section'>) {
  return (
    <section
      data-slot="card"
      className={cn('rounded-lg border bg-card text-card-foreground shadow-card', className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex items-start justify-between gap-4 px-5 pt-5', className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.ComponentProps<'h2'>) {
  return <h2 className={cn('text-[15px] font-semibold leading-[22px]', className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.ComponentProps<'p'>) {
  return <p className={cn('mt-0.5 text-[13px] text-subtle', className)} {...props} />;
}

export function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('px-5 py-5', className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex items-center gap-2 border-t px-5 py-3', className)} {...props} />;
}

// ---------------------------------------------------------------- Badge
/**
 * Status chip: a tinted pill with a coloured dot and sentence-case text. The tint and the dot carry
 * the tone; the text stays in the foreground colour so it always passes 4.5:1. Height 22px.
 */
const badgeVariants = cva(
  'inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded-full border px-2 text-xs font-medium text-foreground',
  {
    variants: {
      tone: {
        neutral: 'border-border bg-raised/70 [--dot:var(--muted-foreground)]',
        success: 'border-success/20 bg-success/8 [--dot:var(--success)]',
        warning: 'border-warning/25 bg-warning/8 [--dot:var(--warning)]',
        danger: 'border-destructive/25 bg-destructive/8 [--dot:var(--destructive)]',
        info: 'border-primary/20 bg-primary-soft [--dot:var(--primary)]',
        progress: 'border-info/20 bg-info/8 [--dot:var(--info)]',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

export type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>['tone']>;

export function Badge({
  className,
  tone,
  dot = true,
  children,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { dot?: boolean }) {
  return (
    <span data-slot="badge" className={cn(badgeVariants({ tone }), className)} {...props}>
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-[var(--dot)]" />}
      {children}
    </span>
  );
}

// ---------------------------------------------------------------- Separator
export function Separator({
  className,
  orientation = 'horizontal',
  ...props
}: React.ComponentProps<typeof SeparatorPrimitive.Root>) {
  return (
    <SeparatorPrimitive.Root
      orientation={orientation}
      className={cn('shrink-0 bg-border', orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px', className)}
      {...props}
    />
  );
}

// ---------------------------------------------------------------- Skeleton
/** Placeholder block with a slow, subtle pulse while data loads. */
export function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return <div aria-hidden className={cn('animate-pulse rounded-md bg-raised', className)} {...props} />;
}

// ---------------------------------------------------------------- Table
export function Table({ className, ...props }: React.ComponentProps<'table'>) {
  return (
    <div className="relative w-full overflow-x-auto">
      <table className={cn('w-full caption-bottom border-collapse text-sm tabular', className)} {...props} />
    </div>
  );
}

export function TableHeader(props: React.ComponentProps<'thead'>) {
  return <thead {...props} />;
}

export function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
  return <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />;
}

export function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
  return (
    <tr
      className={cn('border-b transition-colors duration-150 hover:bg-primary-soft/60 data-[state=selected]:bg-selected', className)}
      {...props}
    />
  );
}

export function TableHead({ className, ...props }: React.ComponentProps<'th'>) {
  return (
    <th
      className={cn(
        'h-10 whitespace-nowrap border-b bg-raised/50 px-3 text-left align-middle text-xs font-semibold text-subtle first:pl-5 last:pr-5',
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: React.ComponentProps<'td'>) {
  return <td className={cn('h-11 px-3 py-2 align-middle first:pl-5 last:pr-5', className)} {...props} />;
}
