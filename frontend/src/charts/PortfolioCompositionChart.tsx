"use client";

import { useMemo } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import HudCard from "@/components/ui/HudCard";
import type { Holding } from "@/types";
import { formatUsd } from "@/lib/format";

const PIE_COLORS = ["#22d3ee", "#f97316", "#8b5cf6", "#10b981", "#eab308", "#ec4899", "#06b6d4", "#84cc16"];

const FALLBACK_DATA = [
  { name: "SOL", value: 52, color: "#22d3ee" },
  { name: "BTC", value: 22, color: "#f97316" },
  { name: "ETH", value: 14, color: "#8b5cf6" },
  { name: "USDC", value: 12, color: "#10b981" },
];

const HUD_TOOLTIP = { background: "var(--panel)", border: "1px solid var(--borderCyan)", borderRadius: 8, boxShadow: "0 0 16px var(--glowCyan)" };

type Props = { holdings?: Holding[]; totalValueUsd?: number };

export default function PortfolioCompositionChart({ holdings = [], totalValueUsd = 0 }: Props) {
  const data = useMemo(() => {
    if (!holdings.length || totalValueUsd <= 0) return FALLBACK_DATA;
    const withPct = holdings
      .map((h) => {
        const valueUsd = h.amount * (h.currentPriceUsd ?? 0);
        const pct = (valueUsd / totalValueUsd) * 100;
        return { name: h.asset, value: Math.round(pct * 100) / 100, valueUsd };
      })
      .filter((d) => d.value > 0)
      .map((d, i) => ({ ...d, color: PIE_COLORS[i % PIE_COLORS.length] }));
    return withPct.length ? withPct : FALLBACK_DATA;
  }, [holdings, totalValueUsd]);

  return (
    <HudCard className="p-4">
      <h3 className="text-base font-semibold text-[var(--cyan)] mb-4">Portfolio composition</h3>
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie data={data} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={2} dataKey="value" nameKey="name">
            {data.map((e, i) => (
              <Cell key={i} fill={e.color} stroke="var(--panel)" strokeWidth={2} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={HUD_TOOLTIP}
            labelStyle={{ color: "var(--text)" }}
            itemStyle={{ color: "var(--text)" }}
            formatter={(v: number, _n: string, props: { payload?: { valueUsd?: number } }) =>
              props.payload?.valueUsd != null ? [formatUsd(props.payload.valueUsd) + ` (${v}%)`, ""] : [`${v}%`, ""]
            }
          />
          <Legend wrapperStyle={{ fontSize: 11 }} formatter={(value) => <span style={{ color: "var(--muted)" }}>{value}</span>} />
        </PieChart>
      </ResponsiveContainer>
    </HudCard>
  );
}
