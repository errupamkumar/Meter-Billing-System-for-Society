'use client';

/**
 * Page-level building blocks: header, states (loading / empty / error), stat card, section,
 * definition list, ID tag. Every screen is composed from these so spacing and type stay uniform.
 */
import * as React from 'react';
import Link from 'next/link';
import { RefreshCw, TriangleExclamationPoint } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/api/errors';
import { Button } from '@/components/ui/button';
import { Card, Skeleton } from '@/components/ui/primitives';
import { Sparkline, TrendChip } from './sparkline';

// ---------------------------------------------------------------- PageHeader
export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="no-print mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-2 inline-flex text-[13px] text-subtle hover:text-foreground">
            ← {back.label}
          </Link>
        )}
        <h1 className="text-2xl leading-[1.2] font-semibold tracking-tight text-foreground sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-subtle">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

// ---------------------------------------------------------------- states
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ElementType;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      {Icon && (
        <div className="mb-3 flex size-10 items-center justify-center rounded-lg border bg-raised">
          <Icon className="size-[18px] text-muted-foreground" strokeWidth={1.5} />
        </div>
      )}
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description && <p className="mt-1 max-w-sm text-[13px] text-subtle">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  error,
  title = 'Could not load this page',
  onRetry,
  className,
}: {
  error: unknown;
  title?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div role="alert" className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      <div className="mb-3 flex size-10 items-center justify-center rounded-lg border bg-raised">
        <TriangleExclamationPoint className="size-[18px] text-destructive" strokeWidth={1.5} />
      </div>
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 max-w-md text-[13px] text-subtle">{getErrorMessage(error)}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          <RefreshCw /> Try again
        </Button>
      )}
    </div>
  );
}

export function LoadingRows({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-3 p-5', className)} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-5" style={{ width: `${92 - ((i * 13) % 35)}%` }} />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- Stat
/**
 * KPI card: label (+ optional icon), large value, optional trend chip against the previous period
 * and an optional sparkline of recent values. Only pass `trend`/`series` from real data.
 */
export function Stat({
  label,
  value,
  hint,
  href,
  loading,
  tone,
  icon: Icon,
  trend,
  series,
  seriesTone,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  href?: string;
  loading?: boolean;
  tone?: 'default' | 'attention';
  icon?: React.ElementType;
  /** Percentage change against the previous period (see `percentChange`). */
  trend?: { change: number | null; higherIsBetter?: boolean };
  /** Recent values, oldest first, drawn as a sparkline. */
  series?: number[];
  seriesTone?: 'primary' | 'success' | 'danger' | 'neutral';
}) {
  const body = (
    <Card
      className={cn(
        'group flex h-full flex-col px-5 py-4',
        href && 'transition-[border-color,box-shadow] duration-150 hover:border-primary/30 hover:shadow-float',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-subtle">{label}</p>
        {Icon && (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary" aria-hidden>
            <Icon className="size-4" strokeWidth={1.75} />
          </span>
        )}
      </div>
      {loading ? (
        <Skeleton className="mt-2 h-8 w-24" />
      ) : (
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <p className={cn('text-[28px] leading-9 font-semibold tracking-tight tabular', tone === 'attention' && 'text-destructive')}>{value}</p>
          {trend && <TrendChip change={trend.change} higherIsBetter={trend.higherIsBetter} />}
        </div>
      )}
      {!loading && series && series.length > 1 && <Sparkline values={series} tone={seriesTone} width={240} height={40} className="mt-3 h-10 w-full" />}
      {hint && <div className="mt-auto pt-1.5 text-xs text-muted-foreground">{hint}</div>}
    </Card>
  );
  return href ? (
    <Link href={href} className="block rounded-lg">
      {body}
    </Link>
  ) : (
    body
  );
}

// ---------------------------------------------------------------- Section (card with title row)
export function Section({
  title,
  description,
  actions,
  children,
  className,
  contentClassName,
  flush,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  /** Remove body padding (tables run edge to edge). */
  flush?: boolean;
}) {
  return (
    <Card className={className}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
          <div className="min-w-0">
            {title && <h2 className="text-[15px] leading-[22px] font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-[13px] text-subtle">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={cn(!flush && 'p-5', contentClassName)}>{children}</div>
    </Card>
  );
}

// ---------------------------------------------------------------- DefinitionList
export function DefinitionList({ items, columns = 2 }: { items: { label: string; value: React.ReactNode }[]; columns?: 1 | 2 | 3 }) {
  return (
    <dl className={cn('grid gap-x-8 gap-y-4', columns === 2 && 'sm:grid-cols-2', columns === 3 && 'sm:grid-cols-3')}>
      {items.map((it) => (
        <div key={it.label} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{it.label}</dt>
          <dd className="mt-0.5 text-sm break-words text-foreground">{it.value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

// ---------------------------------------------------------------- IdTag (signature detail)
/** Identifiers (meter serials, bill numbers, short ids) in mono on a hairline tag. */
export function IdTag({ children, className, title }: { children: React.ReactNode; className?: string; title?: string }) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex h-[22px] max-w-full items-center truncate rounded-[5px] border bg-raised/60 px-1.5 font-mono text-[12px] leading-none text-subtle',
        className,
      )}
    >
      {children}
    </span>
  );
}

export const shortId = (id?: string | null) => (id ? id.slice(0, 8) : '—');
