"use client";

import HudCard from "@/components/ui/HudCard";

type Props = { count: number };

export default function UnclassifiedTxCard({ count }: Props) {
  return (
    <HudCard className="p-4">
      <p className="text-[var(--muted)] text-xs uppercase tracking-wider">Unclassified tx</p>
      <p className={`text-2xl font-bold mt-1 ${count > 0 ? "text-amber-400" : "text-[var(--teal)]"}`}>{count}</p>
    </HudCard>
  );
}
