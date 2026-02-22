"use client";

import { useMemo } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import HudCard from "@/components/ui/HudCard";
import type { Transaction } from "@/types";
import { formatUsd } from "@/lib/format";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const FALLBACK_DATA = [
  { month: "Jan", invested: 2.8, received: 3.2 },
  { month: "Feb", invested: 3.1, received: 3.5 },
  { month: "Mar", invested: 2.9, received: 3.8 },
  { month: "Apr", invested: 3.2, received: 4.1 },
  { month: "May", invested: 3.3, received: 3.9 },
  { month: "Jun", invested: 4.1, received: 3.8 },
];

const currentYear = new Date().getFullYear();
const currentYearStart = new Date(currentYear, 0, 1).getTime();
const currentYearEnd = new Date(currentYear, 11, 31, 23, 59, 59, 999).getTime();

const HUD_TOOLTIP = { background: "var(--panel)", border: "1px solid var(--borderCyan)", borderRadius: 8, boxShadow: "0 0 16px var(--glowCyan)" };
const HUD_AXIS = { stroke: "var(--muted)", fontSize: 11 };
const HUD_GRID = "rgba(34, 211, 238, 0.08)";

type Props = { transactions?: Transaction[] };

export default function GainsOverTimeChart({ transactions = [] }: Props) {
  const data = useMemo(() => {
    const currentYearTxns = transactions.filter((t) => {
      const ts = new Date(t.timestamp).getTime();
      return ts >= currentYearStart && ts <= currentYearEnd;
    });
    if (!currentYearTxns.length) return FALLBACK_DATA;
    const byMonth: Record<number, { invested: number; received: number }> = {};
    for (let m = 0; m < 12; m++) byMonth[m] = { invested: 0, received: 0 };
    for (const tx of currentYearTxns) {
      const m = new Date(tx.timestamp).getMonth();
      const invested = tx.amountInvestedUsd ?? 0;
      const received = tx.amountReceivedUsd ?? 0;
      byMonth[m].invested += invested;
      byMonth[m].received += received;
    }
    return MONTHS.map((month, i) => ({
      month,
      invested: Math.round(byMonth[i].invested * 100) / 100,
      received: Math.round(byMonth[i].received * 100) / 100,
    }));
  }, [transactions]);

  return (
    <HudCard className="p-4">
      <h3 className="text-base font-semibold text-[var(--cyan)] mb-1">Gains over time (YTD)</h3>
      <div className="flex flex-wrap gap-4 mb-3 text-xs text-[var(--muted)]">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-0.5 rounded-full bg-[var(--magenta)]" aria-hidden />
          Invested
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-0.5 rounded-full bg-[var(--teal)]" aria-hidden />
          Received
        </span>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
          <defs>
            <linearGradient id="investedGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--magenta)" stopOpacity={0.25} />
              <stop offset="100%" stopColor="var(--magenta)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="receivedGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--teal)" stopOpacity={0.3} />
              <stop offset="100%" stopColor="var(--teal)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={HUD_GRID} />
          <XAxis dataKey="month" stroke="var(--muted)" tick={HUD_AXIS} />
          <YAxis stroke="var(--muted)" tick={HUD_AXIS} tickFormatter={(v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${Number(v)}`)} />
          <Tooltip contentStyle={HUD_TOOLTIP} labelStyle={{ color: "var(--text)" }} itemStyle={{ color: "var(--text)" }} formatter={(v: number) => [formatUsd(v), ""]} />
          <Area type="monotone" dataKey="invested" stroke="var(--magenta)" fill="url(#investedGrad)" strokeWidth={2} name="Invested" />
          <Area type="monotone" dataKey="received" stroke="var(--teal)" fill="url(#receivedGrad)" strokeWidth={2} name="Received" />
        </AreaChart>
      </ResponsiveContainer>
    </HudCard>
  );
}
