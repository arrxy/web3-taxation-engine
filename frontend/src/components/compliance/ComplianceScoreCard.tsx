"use client";

import HudCard from "@/components/ui/HudCard";

type Props = { score: number };

export default function ComplianceScoreCard({ score }: Props) {
  const level = score >= 70 ? "strong" : score >= 40 ? "moderate" : "weak";
  const color = level === "strong" ? "text-[var(--teal)]" : level === "moderate" ? "text-amber-400" : "text-red-400";
  return (
    <HudCard className="p-5">
      <p className="text-[var(--muted)] text-sm font-[var(--font-orbitron)] uppercase tracking-[0.1em]">Compliance score</p>
      <p className={`text-2xl font-bold font-[var(--font-orbitron)] mt-2 ${color}`}>{score}</p>
      <p className="text-[var(--muted)] text-xs mt-1.5">0–100, higher is better</p>
    </HudCard>
  );
}
