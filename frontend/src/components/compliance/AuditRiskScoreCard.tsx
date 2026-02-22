"use client";

import HudCard from "@/components/ui/HudCard";

type Props = { score: number };

export default function AuditRiskScoreCard({ score }: Props) {
  const level = score <= 33 ? "low" : score <= 66 ? "medium" : "high";
  const color = level === "low" ? "text-[var(--cyan)]" : level === "medium" ? "text-amber-400" : "text-red-400";
  return (
    <HudCard className="p-4">
      <p className="text-[var(--muted)] text-xs uppercase tracking-wider">Audit risk score</p>
      <p className={`text-2xl font-bold mt-1 ${color}`}>{score}</p>
      <p className="text-[var(--muted)] text-xs mt-1">0–100, lower is better</p>
    </HudCard>
  );
}
