"use client";

import { formatUsd, formatPercent } from "@/lib/format";
import HudCard from "@/components/ui/HudCard";

type Props = { value: number; percent?: number };

export default function UnrealizedGainsCard({ value, percent }: Props) {
  return (
    <HudCard className="p-4">
      <p className="text-[var(--muted)] text-xs uppercase tracking-wider">Unrealized gains</p>
      <p className="text-2xl font-bold text-[var(--teal)] mt-1">{formatUsd(value)}</p>
      {percent != null && <p className="text-[var(--muted)] text-sm mt-1">{formatPercent(percent)} of cost basis</p>}
    </HudCard>
  );
}
