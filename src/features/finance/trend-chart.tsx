'use client';

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCurrency, formatNumber } from '@/lib/format';

const axisTick = { fill: 'var(--muted-foreground)', fontSize: 12, fontFamily: 'var(--font-mono)' };

/** Revenue (accent) against expenses (neutral) per period; or expenses alone (accent). */
export function TrendChart({
  data,
  height = 280,
  expensesOnly,
}: {
  data: { label: string; revenue: number; expenses: number }[];
  height?: number;
  expensesOnly?: boolean;
}) {
  const summary = data
    .map((d) => (expensesOnly ? `${d.label}: ${formatCurrency(d.expenses)}` : `${d.label}: revenue ${formatCurrency(d.revenue)}, expenses ${formatCurrency(d.expenses)}`))
    .join('; ');
  return (
    <div style={{ height }} className="w-full" role="img" aria-label={`${expensesOnly ? 'Expenses' : 'Revenue and expenses'} by period. ${summary}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }} barCategoryGap="24%" barGap={2}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} tick={axisTick} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(v) => (Math.abs(Number(v)) >= 100000 ? `${formatNumber(Number(v) / 100000, 1)}L` : formatNumber(Number(v), 0))}
            tick={axisTick}
          />
          <Tooltip
            cursor={{ fill: 'var(--hover)' }}
            contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13, boxShadow: 'var(--shadow-float)' }}
            labelStyle={{ color: 'var(--subtle)', marginBottom: 2 }}
            formatter={(v, name) => [formatCurrency(Number(v)), name === 'revenue' ? 'Revenue' : 'Expenses']}
          />
          {!expensesOnly && (
            <Legend
              verticalAlign="top"
              align="right"
              height={28}
              iconType="circle"
              iconSize={8}
              formatter={(v) => <span className="text-xs text-subtle">{v === 'revenue' ? 'Revenue' : 'Expenses'}</span>}
            />
          )}
          {!expensesOnly && <Bar dataKey="revenue" fill="var(--primary)" radius={[3, 3, 0, 0]} maxBarSize={28} />}
          <Bar
            dataKey="expenses"
            fill={expensesOnly ? 'var(--primary)' : 'color-mix(in oklab, var(--foreground) 22%, transparent)'}
            radius={[3, 3, 0, 0]}
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
