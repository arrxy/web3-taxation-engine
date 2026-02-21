"use client";

import HudCard from "@/components/ui/HudCard";

type Props = { percent: number; priced: number; missing: number };

export default function DataCoverageCard({ percent, priced, missing }: Props) {
  return (
    <HudCard className="p-4">
      <p className="text-[var(--muted)] text-xs uppercase tracking-wider">Data coverage</p>
      <p className="text-2xl font-bold text-[var(--cyan)] mt-1">{percent}%</p>
      <p className="text-[var(--muted)] text-xs mt-1">{priced} priced, {missing} missing</p>
    </HudCard>
  );
}
