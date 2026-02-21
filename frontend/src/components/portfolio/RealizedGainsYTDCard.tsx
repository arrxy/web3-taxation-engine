"use client";

import { formatUsd } from "@/lib/format";
import HudCard from "@/components/ui/HudCard";

type Props = { value: number };

export default function RealizedGainsYTDCard({ value }: Props) {
  return (
    <HudCard className="p-4">
      <p className="text-[var(--muted)] text-xs uppercase tracking-wider">Realized gains (YTD)</p>
      <p className="text-2xl font-bold text-[var(--text)] mt-1">{formatUsd(value)}</p>
    </HudCard>
  );
}
