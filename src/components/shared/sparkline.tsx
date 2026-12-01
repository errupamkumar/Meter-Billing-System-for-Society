/**
 * Tiny trend graphics for KPI cards: a dependency-free SVG sparkline (no chart library, so cards
 * render instantly) and a trend chip ("+12.5%" in green or red, depending on whether up is good).
 * Server-safe: only `useId`, no browser APIs.
 */
import * as React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Line and closed-area SVG paths for `values` scaled into a width × height box (2px inset). */
export function sparklinePaths(values: number[], width: number, height: number): { line: string; area: string } | null {
  const pts = values.filter((v) => Number.isFinite(v));
  if (pts.length < 2) return null;
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const pad = 2;
  const stepX = (width - pad * 2) / (pts.length - 1);
  const y = (v: number) => (max === min ? height / 2 : pad + (1 - (v - min) / span) * (height - pad * 2));
  const coords = pts.map((v, i) => [pad + i * stepX, y(v)] as const);
  const line = coords.map(([x, yy], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${yy.toFixed(2)}`).join(' ');
  const last = coords[coords.length - 1];
  const area = `${line} L${last[0].toFixed(2)} ${height} L${coords[0][0].toFixed(2)} ${height} Z`;
  return { line, area };
}

export function Sparkline({
  values,
  width = 120,
  height = 36,
  tone = 'primary',
  className,
  label,
}: {
  values: number[];
  width?: number;
  height?: number;
  tone?: 'primary' | 'success' | 'danger' | 'neutral' | 'inverse';
  className?: string;
  /** Accessible summary; omit when the card already states the numbers (then it is decorative). */
  label?: string;
}) {
  // useId keeps the gradient id identical between server render and hydration.
  const id = `spark${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const paths = sparklinePaths(values, width, height);
  if (!paths) return null;
  const color = { primary: 'var(--chart-1)', success: 'var(--success)', danger: 'var(--destructive)', neutral: 'var(--muted-foreground)', inverse: '#ffffff' }[tone];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      preserveAspectRatio="none"
      className={cn('overflow-visible', className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.28} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={paths.area} fill={`url(#${id})`} />
      <path d={paths.line} fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Percentage change from `previous` to `current`; null when there is nothing to compare against. */
export function percentChange(current: number, previous: number | null | undefined): number | null {
  if (previous === null || previous === undefined || previous === 0 || !Number.isFinite(previous)) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

/** "+12.5%" chip, green when the movement is good, red when bad, grey when flat. */
export function TrendChip({ change, higherIsBetter = true, className }: { change: number | null; higherIsBetter?: boolean; className?: string }) {
  if (change === null) return null;
  const flat = Math.abs(change) < 0.05;
  const up = change > 0;
  const good = up === higherIsBetter;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center gap-0.5 rounded-full border px-1.5 text-xs font-medium tabular',
        flat
          ? 'border-border bg-raised/70 text-subtle'
          : good
            ? 'border-success/25 bg-success/10 text-foreground [&_svg]:text-success'
            : 'border-destructive/25 bg-destructive/10 text-foreground [&_svg]:text-destructive',
        className,
      )}
    >
      <Icon className="size-3.5" strokeWidth={2} aria-hidden="true" />
      {flat ? '0%' : `${up ? '+' : '−'}${Math.abs(change).toFixed(1)}%`}
      <span className="sr-only">{flat ? ' no change' : up ? ' higher than before' : ' lower than before'}</span>
    </span>
  );
}
