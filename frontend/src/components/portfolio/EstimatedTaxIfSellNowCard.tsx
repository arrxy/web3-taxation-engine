"use client";

import { formatUsd } from "@/lib/format";
import HudCard from "@/components/ui/HudCard";

type Props = { value: number; onDrilldown?: () => void };

export default function EstimatedTaxIfSellNowCard({ value, onDrilldown }: Props) {
  return (
    <HudCard className="p-4">
      <p className="text-[var(--muted)] text-xs uppercase tracking-wider">Est. tax if sell now</p>
      <p className="text-2xl font-bold text-amber-400 mt-1">{formatUsd(value)}</p>
      {onDrilldown && (
        <button type="button" onClick={onDrilldown} className="text-xs text-[var(--cyan)] hover:underline mt-1">
          View formula
        </button>
      )}
    </HudCard>
  );
}
