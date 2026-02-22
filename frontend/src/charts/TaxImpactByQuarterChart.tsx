"use client";

import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import HudCard from "@/components/ui/HudCard";

type QuarterRow = {
  label: string;
  taxUsd: number;
  grossProceedsUsd: number;
  netProceedsUsd: number;
  realizedGainsUsd: number;
};

type Props = { data: QuarterRow[] };

const HUD_TOOLTIP = { background: "var(--panel)", border: "1px solid var(--borderCyan)", borderRadius: 8, boxShadow: "0 0 16px var(--glowCyan)" };
const HUD_GRID = "rgba(34, 211, 238, 0.08)";

const SERIES_COLORS: Record<string, string> = {
  grossProceedsUsd: "rgba(20, 184, 166, 0.95)",
  taxUsd: "rgba(245, 158, 11, 0.95)",
  netProceedsUsd: "#00E5B4",
  realizedGainsUsd: "#8B5CF6",
};

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; dataKey: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-lg px-3 py-2"
      style={{
        background: "var(--panel)",
        border: "1px solid var(--borderCyan)",
        borderRadius: 8,
        boxShadow: "0 0 16px var(--glowCyan)",
      }}
    >
      <p className="text-base font-semibold text-[var(--text)] mb-2">{label}</p>
      {payload.map((entry) => {
        const color = SERIES_COLORS[entry.dataKey] ?? entry.color ?? "var(--text)";
        const value = typeof entry.value === "number" ? `$${entry.value.toLocaleString()}` : String(entry.value);
        return (
          <p key={entry.dataKey} className="text-sm mb-1 last:mb-0" style={{ color }}>
            {entry.name}: {value}
          </p>
        );
      })}
    </div>
  );
}

export default function TaxImpactByQuarterChart({ data }: Props) {
  return (
    <HudCard className="p-5">
      <h3 className="text-base font-semibold text-[var(--cyan)] mb-4">Quarterly cashflow and tax burden</h3>
      <ResponsiveContainer width="100%" height={250}>
        <ComposedChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={HUD_GRID} />
          <XAxis dataKey="label" stroke="var(--muted)" tick={{ fontSize: 11, fill: "var(--muted)" }} />
          <YAxis stroke="var(--muted)" tick={{ fontSize: 11, fill: "var(--muted)" }} tickFormatter={(v) => (v >= 1000 ? `$${v / 1000}k` : `$${v}`)} />
          <Tooltip content={<ChartTooltip />} />
          <Legend wrapperStyle={{ fontSize: 11 }} formatter={(value) => <span style={{ color: "var(--muted)" }}>{value}</span>} />
          <Bar dataKey="grossProceedsUsd" fill="rgba(20, 184, 166, 0.35)" stroke="rgba(20,184,166,0.8)" name="Gross proceeds" radius={[4, 4, 0, 0]} />
          <Bar dataKey="taxUsd" fill="rgba(245, 158, 11, 0.5)" stroke="rgba(245,158,11,0.95)" name="Tax estimate" radius={[4, 4, 0, 0]} />
          <Line type="monotone" dataKey="netProceedsUsd" stroke="#00E5B4" strokeWidth={2.5} dot={{ r: 3, strokeWidth: 1, fill: "#00E5B4" }} name="Net proceeds" />
          <Line type="monotone" dataKey="realizedGainsUsd" stroke="#8B5CF6" strokeWidth={2} strokeDasharray="6 4" dot={{ r: 3, strokeWidth: 1, fill: "#8B5CF6" }} name="Realized gains" />
        </ComposedChart>
      </ResponsiveContainer>
    </HudCard>
  );
}
