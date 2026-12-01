'use client';

/**
 * Lazy wrapper: the chart library (recharts, ~470 KB) loads only when a usage chart is on screen.
 * The box keeps its height while it loads.
 */
import dynamic from 'next/dynamic';
import type { ComponentProps } from 'react';
import { Skeleton } from '@/components/ui/primitives';
import type { UsageChart as UsageChartImpl } from './usage-chart-impl';

const Inner = dynamic(() => import('./usage-chart-impl').then((m) => m.UsageChart), {
  ssr: false,
  loading: () => <Skeleton className="size-full" />,
});

export function UsageChart(props: ComponentProps<typeof UsageChartImpl>) {
  return (
    <div style={{ height: props.height ?? 280 }} className="w-full">
      <Inner {...props} />
    </div>
  );
}
