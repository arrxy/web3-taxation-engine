"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import HudCard from "@/components/ui/HudCard";

type Point = { date: string; history?: number; projection?: number };

type Props = { data: Point[]; asset?: string };

const HUD_TOOLTIP = { background: "var(--panel)", border: "1px solid var(--borderCyan)", borderRadius: 8, boxShadow: "0 0 16px var(--glowCyan)" };
const HUD_GRID = "rgba(34, 211, 238, 0.08)";

export default function PriceHistoryAndProjectionChart({ data, asset = "SOL" }: Props) {
  return (
    <HudCard className="p-5">
      <h3 className="text-base font-semibold text-[var(--cyan)] mb-4">Price history & projection ({asset})</h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={HUD_GRID} />
          <XAxis dataKey="date" stroke="var(--muted)" tick={{ fontSize: 10, fill: "var(--muted)" }} />
          <YAxis stroke="var(--muted)" tick={{ fontSize: 11, fill: "var(--muted)" }} tickFormatter={(v) => `$${v}`} />
          <Tooltip contentStyle={HUD_TOOLTIP} labelStyle={{ color: "var(--text)" }} itemStyle={{ color: "var(--text)" }} />
          <Legend wrapperStyle={{ fontSize: 11 }} formatter={(value) => <span style={{ color: "var(--muted)" }}>{value}</span>} />
          <Line type="monotone" dataKey="history" stroke="var(--cyan)" strokeWidth={2} name="History" dot={false} />
          <Line type="monotone" dataKey="projection" stroke="var(--magenta)" strokeDasharray="4 4" strokeWidth={2} name="Projection" dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </HudCard>
  );
}
