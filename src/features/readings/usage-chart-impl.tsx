'use client';

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatNumber } from '@/lib/format';

/** Monthly consumption bars. One accent, on the latest period; earlier periods stay neutral. */
export function UsageChart({ data, height = 280 }: { data: { period: string; usage: number }[]; height?: number }) {
  return (
    <div style={{ height }} className="w-full" role="img" aria-label={`Usage by month: ${data.map((d) => `${d.period} ${d.usage} kWh`).join(', ')}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="period" tickLine={false} axisLine={false} tickMargin={8} tick={{ fill: 'var(--muted-foreground)', fontSize: 12, fontFamily: 'var(--font-mono)' }} />
          <YAxis tickLine={false} axisLine={false} width={48} tick={{ fill: 'var(--muted-foreground)', fontSize: 12, fontFamily: 'var(--font-mono)' }} />
          <Tooltip
            cursor={{ fill: 'var(--hover)' }}
            contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13, boxShadow: 'var(--shadow-float)' }}
            labelStyle={{ color: 'var(--subtle)', marginBottom: 2 }}
            formatter={(v) => [`${formatNumber(Number(v))} kWh`, 'Usage']}
          />
          <Bar dataKey="usage" radius={[4, 4, 0, 0]} maxBarSize={44}>
            {data.map((d, i) => (
              <Cell key={d.period + i} fill={i === data.length - 1 ? 'var(--chart-1)' : 'color-mix(in oklab, var(--foreground) 16%, transparent)'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
