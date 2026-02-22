"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import HudCard from "@/components/ui/HudCard";

type Point = {
  period: string;
  cumulativeGrossUsd: number;
  cumulativeTaxUsd: number;
  cumulativeNetUsd: number;
  cumulativeRealizedGainsUsd: number;
};

type Props = { data: Point[] };

const HUD_TOOLTIP = { background: "var(--panel)", border: "1px solid var(--borderCyan)", borderRadius: 8, boxShadow: "0 0 16px var(--glowCyan)" };
const HUD_GRID = "rgba(34, 211, 238, 0.08)";

export default function NetProceedsOverTimeChart({ data }: Props) {
  return (
    <HudCard className="p-5">
      <h3 className="text-base font-semibold text-[var(--cyan)] mb-4">Cumulative scenario outcomes</h3>
      <ResponsiveContainer width="100%" height={230}>
        <LineChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={HUD_GRID} />
          <XAxis dataKey="period" stroke="var(--muted)" tick={{ fontSize: 11, fill: "var(--muted)" }} />
          <YAxis stroke="var(--muted)" tick={{ fontSize: 11, fill: "var(--muted)" }} tickFormatter={(v) => (v >= 1000 ? `$${v / 1000}k` : `$${v}`)} />
          <Tooltip contentStyle={HUD_TOOLTIP} formatter={(v: number) => [`$${v.toLocaleString()}`, ""]} />
          <Legend wrapperStyle={{ fontSize: 11 }} formatter={(value) => <span style={{ color: "var(--muted)" }}>{value}</span>} />
          <Line type="monotone" dataKey="cumulativeGrossUsd" stroke="#22D3EE" strokeWidth={2} dot={{ fill: "#22D3EE", r: 2 }} name="Gross proceeds" />
          <Line type="monotone" dataKey="cumulativeTaxUsd" stroke="#F59E0B" strokeWidth={2} strokeDasharray="4 4" dot={{ fill: "#F59E0B", r: 2 }} name="Tax accrued" />
          <Line type="monotone" dataKey="cumulativeNetUsd" stroke="#14B8A6" strokeWidth={2.5} dot={{ fill: "#14B8A6", r: 3 }} name="Net proceeds" />
          <Line type="monotone" dataKey="cumulativeRealizedGainsUsd" stroke="#8B5CF6" strokeWidth={2} strokeDasharray="8 5" dot={{ fill: "#8B5CF6", r: 2 }} name="Realized gains" />
        </LineChart>
      </ResponsiveContainer>
    </HudCard>
  );
}
