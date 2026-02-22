"use client";

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import HudCard from "@/components/ui/HudCard";

const DATA = [
  { month: "Jan", shortTerm: 2.8, longTerm: 3.2 },
  { month: "Feb", shortTerm: 3.1, longTerm: 3.5 },
  { month: "Mar", shortTerm: 2.9, longTerm: 3.8 },
  { month: "Apr", shortTerm: 3.2, longTerm: 4.1 },
  { month: "May", shortTerm: 3.3, longTerm: 3.9 },
  { month: "Jun", shortTerm: 4.1, longTerm: 3.8 },
];

const HUD_TOOLTIP = { background: "var(--panel)", border: "1px solid var(--borderCyan)", borderRadius: 8, boxShadow: "0 0 16px var(--glowCyan)" };
const HUD_AXIS = { stroke: "var(--muted)", fontSize: 11 };
const HUD_GRID = "rgba(34, 211, 238, 0.08)";

export default function GainsOverTimeChart() {
  return (
    <HudCard className="p-4">
      <h3 className="text-sm font-semibold text-[var(--cyan)] mb-4">Gains over time</h3>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={DATA} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
          <defs>
            <linearGradient id="shortGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--magenta)" stopOpacity={0.25} />
              <stop offset="100%" stopColor="var(--magenta)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="longGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--teal)" stopOpacity={0.3} />
              <stop offset="100%" stopColor="var(--teal)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={HUD_GRID} />
          <XAxis dataKey="month" stroke="var(--muted)" tick={HUD_AXIS} />
          <YAxis stroke="var(--muted)" tick={HUD_AXIS} tickFormatter={(v) => `$${v}k`} />
          <Tooltip contentStyle={HUD_TOOLTIP} labelStyle={{ color: "var(--muted)" }} formatter={(v: number) => [`$${v}k`, ""]} />
          <Area type="monotone" dataKey="shortTerm" stroke="var(--magenta)" fill="url(#shortGrad)" strokeWidth={2} name="Short-term" />
          <Area type="monotone" dataKey="longTerm" stroke="var(--teal)" fill="url(#longGrad)" strokeWidth={2} name="Long-term" />
        </AreaChart>
      </ResponsiveContainer>
    </HudCard>
  );
}
