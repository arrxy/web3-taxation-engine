"use client";

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import HudCard from "@/components/ui/HudCard";

type Point = { period: string; value: number };

type Props = { data: Point[] };

const HUD_TOOLTIP = { background: "var(--panel)", border: "1px solid var(--borderCyan)", borderRadius: 8, boxShadow: "0 0 16px var(--glowCyan)" };
const HUD_GRID = "rgba(34, 211, 238, 0.08)";

export default function HoldingsRemainingOverTimeChart({ data }: Props) {
  return (
    <HudCard className="p-5">
      <h3 className="text-sm font-semibold text-[var(--cyan)] mb-4">Holdings remaining over time</h3>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
          <defs>
            <linearGradient id="holdRemainingGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={HUD_GRID} />
          <XAxis dataKey="period" stroke="var(--muted)" tick={{ fontSize: 11, fill: "var(--muted)" }} />
          <YAxis stroke="var(--muted)" tick={{ fontSize: 11, fill: "var(--muted)" }} tickFormatter={(v) => `$${v / 1000}k`} />
          <Tooltip contentStyle={HUD_TOOLTIP} formatter={(v: number) => [`$${v.toLocaleString()}`, ""]} />
          <Area type="monotone" dataKey="value" stroke="var(--cyan)" fill="url(#holdRemainingGrad)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </HudCard>
  );
}
