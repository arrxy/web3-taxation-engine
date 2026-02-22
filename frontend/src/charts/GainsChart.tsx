"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const SAMPLE_DATA = [
  { period: "Jan", shortTerm: 2800, longTerm: 3200 },
  { period: "Feb", shortTerm: 3100, longTerm: 3500 },
  { period: "Mar", shortTerm: 2900, longTerm: 3800 },
  { period: "Apr", shortTerm: 3200, longTerm: 4100 },
  { period: "May", shortTerm: 3300, longTerm: 3900 },
  { period: "Jun", shortTerm: 32100, longTerm: 3800 },
  { period: "Jul", shortTerm: 3800, longTerm: 3300 },
];

type Props = {
  data?: { period: string; shortTerm: number; longTerm: number }[];
  height?: number;
};

export default function GainsChart({ data = SAMPLE_DATA, height = 260 }: Props) {
  return (
    <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-4">
      <h3 className="text-base font-semibold text-slate-200 mb-4">Gains Over Time</h3>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="period" stroke="#94a3b8" tick={{ fontSize: 12 }} />
          <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}`} />
          <Tooltip
            contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: 8 }}
            labelStyle={{ color: "#94a3b8" }}
            formatter={(value: number) => [`$${value.toLocaleString()}`, ""]}
          />
          <Legend
            wrapperStyle={{ fontSize: 12 }}
            formatter={(value) => (
              <span className="text-slate-400">{value === "shortTerm" ? "Short-term" : "Long-term"}</span>
            )}
          />
          <Line
            type="monotone"
            dataKey="shortTerm"
            stroke="#f97316"
            strokeWidth={2}
            dot={{ fill: "#f97316", r: 3 }}
            name="shortTerm"
          />
          <Line
            type="monotone"
            dataKey="longTerm"
            stroke="#22c55e"
            strokeWidth={2}
            dot={{ fill: "#22c55e", r: 3 }}
            name="longTerm"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
