'use client';

/**
 * Lazy wrapper: the chart library (recharts, ~470 KB) loads only when a chart is on screen, so
 * dashboards and reports paint their figures first. The box keeps its height while it loads.
 */
import dynamic from 'next/dynamic';
import type { ComponentProps } from 'react';
import { Skeleton } from '@/components/ui/primitives';
import type { TrendChart as TrendChartImpl } from './trend-chart-impl';

const Inner = dynamic(() => import('./trend-chart-impl').then((m) => m.TrendChart), {
  ssr: false,
  loading: () => <Skeleton className="size-full" />,
});

export function TrendChart(props: ComponentProps<typeof TrendChartImpl>) {
  return (
    <div style={{ height: props.height ?? 280 }} className="w-full">
      <Inner {...props} />
    </div>
  );
}
