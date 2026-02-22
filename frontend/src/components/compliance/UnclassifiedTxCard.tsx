"use client";

import HudCard from "@/components/ui/HudCard";

type Props = { count: number };

export default function UnclassifiedTxCard({ count }: Props) {
  return (
    <HudCard className="p-5">
      <p className="text-[var(--muted)] text-sm font-[var(--font-orbitron)] uppercase tracking-[0.1em]">Unclassified tx</p>
      <p className={`text-2xl font-bold font-[var(--font-orbitron)] mt-2 ${count > 0 ? "text-amber-400" : "text-[var(--teal)]"}`}>{count}</p>
      <p className="text-[var(--muted)] text-xs mt-1.5">unclassified transactions</p>
    </HudCard>
  );
}
