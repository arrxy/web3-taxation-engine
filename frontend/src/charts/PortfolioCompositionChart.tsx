"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import HudCard from "@/components/ui/HudCard";

const DATA = [
  { name: "SOL", value: 52, color: "#22d3ee" },
  { name: "BTC", value: 22, color: "#f97316" },
  { name: "ETH", value: 14, color: "#8b5cf6" },
  { name: "USDC", value: 12, color: "#10b981" },
];

const HUD_TOOLTIP = { background: "var(--panel)", border: "1px solid var(--borderCyan)", borderRadius: 8, boxShadow: "0 0 16px var(--glowCyan)" };

export default function PortfolioCompositionChart() {
  return (
    <HudCard className="p-4">
      <h3 className="text-sm font-semibold text-[var(--cyan)] mb-4">Portfolio composition</h3>
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie data={DATA} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={2} dataKey="value" nameKey="name">
            {DATA.map((e, i) => (
              <Cell key={i} fill={e.color} stroke="var(--panel)" strokeWidth={2} />
            ))}
          </Pie>
          <Tooltip contentStyle={HUD_TOOLTIP} formatter={(v: number) => [`${v}%`, ""]} />
          <Legend wrapperStyle={{ fontSize: 11 }} formatter={(value) => <span style={{ color: "var(--muted)" }}>{value}</span>} />
        </PieChart>
      </ResponsiveContainer>
    </HudCard>
  );
}
