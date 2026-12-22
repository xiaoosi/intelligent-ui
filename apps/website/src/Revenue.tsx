import {
  ResponsiveContainer,
  BarChart,
  CartesianGrid,
  Bar,
  XAxis,
  Tooltip,
} from 'recharts';
import { money } from './registry';
export default function Revenue({
  rows,
}: {
  rows: { name: string; amount: number }[];
}) {
  return (
    <div className="revenue">
      <div className="caption">Annual revenue · Sample data</div>
      <div className="amount">
        {money(rows.reduce((a, b) => a + b.amount, 0))}
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={rows}>
          <CartesianGrid
            vertical={false}
            stroke="var(--border)"
            strokeDasharray="3 4"
          />
          <XAxis
            dataKey="name"
            stroke="var(--muted)"
            tickLine={false}
            axisLine={false}
            fontSize={11}
          />
          <Tooltip
            cursor={{ fill: 'var(--soft)' }}
            contentStyle={{ background: 'var(--card)', borderRadius: 8 }}
            formatter={(v) => money(Number(v))}
          />
          <Bar
            dataKey="amount"
            name="Revenue"
            radius={[5, 5, 0, 0]}
            fill="var(--accent)"
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
