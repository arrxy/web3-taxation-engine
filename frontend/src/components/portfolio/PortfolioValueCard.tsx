"use client";

import { formatUsd } from "@/lib/format";
import HudCard from "@/components/ui/HudCard";

type Props = { value: number; asOf?: string };

export default function PortfolioValueCard({ value, asOf }: Props) {
  return (
    <HudCard className="p-4">
      <p className="text-[var(--muted)] text-xs uppercase tracking-wider">Portfolio value</p>
      <p className="text-2xl font-bold text-[var(--cyan)] mt-1">{formatUsd(value)}</p>
      {asOf && <p className="text-[var(--muted)] text-xs mt-1">As of {new Date(asOf).toLocaleDateString()}</p>}
    </HudCard>
  );
}
