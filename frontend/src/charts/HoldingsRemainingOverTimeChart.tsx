"use client";

import { AreaChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import HudCard from "@/components/ui/HudCard";

type Point = {
  period: string;
  holdingsRemainingUsd: number;
  cumulativeSoldUsd: number;
  cumulativeTaxUsd: number;
};

type Props = { data: Point[] };

const HUD_TOOLTIP = { background: "var(--panel)", border: "1px solid var(--borderCyan)", borderRadius: 8, boxShadow: "0 0 16px var(--glowCyan)" };
const HUD_GRID = "rgba(34, 211, 238, 0.08)";

export default function HoldingsRemainingOverTimeChart({ data }: Props) {
  return (
    <HudCard className="p-5">
      <h3 className="text-base font-semibold text-[var(--cyan)] mb-4">Portfolio drawdown trajectory</h3>
      <ResponsiveContainer width="100%" height={230}>
        <AreaChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
          <defs>
            <linearGradient id="holdRemainingGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={HUD_GRID} />
          <XAxis dataKey="period" stroke="var(--muted)" tick={{ fontSize: 11, fill: "var(--muted)" }} />
          <YAxis stroke="var(--muted)" tick={{ fontSize: 11, fill: "var(--muted)" }} tickFormatter={(v) => (v >= 1000 ? `$${v / 1000}k` : `$${v}`)} />
          <Tooltip contentStyle={HUD_TOOLTIP} labelStyle={{ color: "var(--text)" }} itemStyle={{ color: "var(--text)" }} formatter={(v: number) => [`$${v.toLocaleString()}`, ""]} />
          <Legend wrapperStyle={{ fontSize: 11 }} formatter={(value) => <span style={{ color: "var(--muted)" }}>{value}</span>} />
          <Area type="monotone" dataKey="holdingsRemainingUsd" stroke="var(--cyan)" fill="url(#holdRemainingGrad)" strokeWidth={2} name="Remaining portfolio" />
          <Line type="monotone" dataKey="cumulativeSoldUsd" stroke="#00E5B4" strokeWidth={2} dot={{ fill: "#00E5B4", r: 2 }} name="Cumulative sold" />
          <Line type="monotone" dataKey="cumulativeTaxUsd" stroke="#F59E0B" strokeWidth={2} strokeDasharray="4 4" dot={{ fill: "#F59E0B", r: 2 }} name="Cumulative tax" />
        </AreaChart>
      </ResponsiveContainer>
    </HudCard>
  );
}
