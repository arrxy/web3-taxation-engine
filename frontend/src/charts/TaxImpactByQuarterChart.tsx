"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import HudCard from "@/components/ui/HudCard";

type QuarterRow = { label: string; taxUsd: number; proceedsUsd: number };

type Props = { data: QuarterRow[] };

const HUD_TOOLTIP = { background: "var(--panel)", border: "1px solid var(--borderCyan)", borderRadius: 8, boxShadow: "0 0 16px var(--glowCyan)" };
const HUD_GRID = "rgba(34, 211, 238, 0.08)";

export default function TaxImpactByQuarterChart({ data }: Props) {
  return (
    <HudCard className="p-5">
      <h3 className="text-sm font-semibold text-[var(--cyan)] mb-4">Tax impact by quarter</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={HUD_GRID} />
          <XAxis dataKey="label" stroke="var(--muted)" tick={{ fontSize: 11, fill: "var(--muted)" }} />
          <YAxis stroke="var(--muted)" tick={{ fontSize: 11, fill: "var(--muted)" }} tickFormatter={(v) => `$${v / 1000}k`} />
          <Tooltip contentStyle={HUD_TOOLTIP} formatter={(v: number) => [`$${v.toLocaleString()}`, ""]} />
          <Legend wrapperStyle={{ fontSize: 11 }} formatter={(value) => <span style={{ color: "var(--muted)" }}>{value}</span>} />
          <Bar dataKey="taxUsd" fill="rgba(245, 158, 11, 0.6)" name="Tax" radius={[4, 4, 0, 0]} />
          <Bar dataKey="proceedsUsd" fill="rgba(20, 184, 166, 0.6)" name="Proceeds" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </HudCard>
  );
}
