"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const SAMPLE_DATA = [
  { scenario: "Today", taxOwed: 14200, netProfit: 10800 },
  { scenario: "60 Days Ago", taxOwed: 12800, netProfit: 12200 },
  { scenario: "End of Year", taxOwed: 11500, netProfit: 13500 },
];

type Props = {
  data?: { scenario: string; taxOwed: number; netProfit: number }[];
  height?: number;
};

export default function TaxImpactChart({ data = SAMPLE_DATA, height = 280 }: Props) {
  return (
    <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-4">
      <h3 className="text-base font-semibold text-slate-200 mb-4">Tax Impact Comparison</h3>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="scenario" stroke="#94a3b8" tick={{ fontSize: 12 }} />
          <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}`} />
          <Tooltip
            contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: 8 }}
            formatter={(value: number) => [`$${value.toLocaleString()}`, ""]}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="taxOwed" fill="#ef4444" name="Tax Owed" radius={[4, 4, 0, 0]} />
          <Bar dataKey="netProfit" fill="#22c55e" name="Net Profit" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
