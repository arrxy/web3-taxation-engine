"use client";

import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import HudCard from "@/components/ui/HudCard";
import type { Transaction } from "@/types";

const FALLBACK_DATA = [
  { type: "Buy", count: 0 },
  { type: "Sell", count: 0 },
  { type: "Swap", count: 0 },
  { type: "Transfer", count: 0 },
];

const HUD_TOOLTIP = { background: "var(--panel)", border: "1px solid var(--borderCyan)", borderRadius: 8, boxShadow: "0 0 16px var(--glowCyan)" };
const HUD_GRID = "rgba(34, 211, 238, 0.08)";

const currentYear = new Date().getFullYear();
const currentYearStart = new Date(currentYear, 0, 1).getTime();
const currentYearEnd = new Date(currentYear, 11, 31, 23, 59, 59, 999).getTime();

function isCurrentYear(timestamp: string): boolean {
  const t = new Date(timestamp).getTime();
  return t >= currentYearStart && t <= currentYearEnd;
}

function txTypeToCategory(txType: string): "Buy" | "Sell" | "Swap" | "Transfer" {
  switch (txType) {
    case "buy": return "Buy";
    case "sell": return "Sell";
    case "swap": return "Swap";
    case "transfer_in":
    case "transfer_out":
    default: return "Transfer";
  }
}

type Props = { transactions?: Transaction[] };

export default function TaxableEventsBreakdownChart({ transactions = [] }: Props) {
  const data = useMemo(() => {
    const ytd = transactions.filter((t) => isCurrentYear(t.timestamp));
    const counts = { Buy: 0, Sell: 0, Swap: 0, Transfer: 0 };
    for (const t of ytd) {
      const cat = txTypeToCategory(t.txType);
      counts[cat]++;
    }
    return [
      { type: "Buy", count: counts.Buy },
      { type: "Sell", count: counts.Sell },
      { type: "Swap", count: counts.Swap },
      { type: "Transfer", count: counts.Transfer },
    ];
  }, [transactions]);

  const chartData = data.every((d) => d.count === 0) ? FALLBACK_DATA : data;

  return (
    <HudCard className="p-4 h-full flex flex-col">
      <h3 className="text-base font-semibold text-[var(--cyan)] mb-6">Taxable events breakdown</h3>
      <div className="flex-1 flex justify-center items-center min-h-0">
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={chartData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={HUD_GRID} />
            <XAxis dataKey="type" stroke="var(--muted)" tick={{ fontSize: 11, fill: "var(--muted)" }} />
            <YAxis stroke="var(--muted)" tick={{ fontSize: 11, fill: "var(--muted)" }} />
            <Tooltip contentStyle={HUD_TOOLTIP} />
            <Bar dataKey="count" fill="rgba(34, 211, 238, 0.5)" stroke="var(--cyan)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </HudCard>
  );
}
