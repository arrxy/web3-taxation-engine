"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import HudCard from "@/components/ui/HudCard";

const DATA = [
  { type: "Buy", count: 12 },
  { type: "Sell", count: 8 },
  { type: "Swap", count: 15 },
  { type: "Transfer", count: 4 },
];

const HUD_TOOLTIP = { background: "var(--panel)", border: "1px solid var(--borderCyan)", borderRadius: 8, boxShadow: "0 0 16px var(--glowCyan)" };
const HUD_GRID = "rgba(34, 211, 238, 0.08)";

export default function TaxableEventsBreakdownChart() {
  return (
    <HudCard className="p-4">
      <h3 className="text-sm font-semibold text-[var(--cyan)] mb-4">Taxable events breakdown</h3>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={DATA} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={HUD_GRID} />
          <XAxis dataKey="type" stroke="var(--muted)" tick={{ fontSize: 11, fill: "var(--muted)" }} />
          <YAxis stroke="var(--muted)" tick={{ fontSize: 11, fill: "var(--muted)" }} />
          <Tooltip contentStyle={HUD_TOOLTIP} />
          <Bar dataKey="count" fill="rgba(34, 211, 238, 0.5)" stroke="var(--cyan)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </HudCard>
  );
}
