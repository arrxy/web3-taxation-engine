"use client";

import { useEffect, useState } from "react";
import { useAppState } from "@/state/AppState";
import { getNemotronInsights } from "@/api/client";
import { getPortfolioSnapshot } from "@/api/client";
import type { AiInsight } from "@/types";
import HudCard from "@/components/ui/HudCard";

export default function AIInsightsPanel() {
  const { setExplainability } = useAppState();
  const [insight, setInsight] = useState<AiInsight | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const portfolio = await getPortfolioSnapshot();
        const result = await getNemotronInsights(portfolio, null, []);
        if (!cancelled) setInsight(result);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleSelect = () => {
    if (insight)
      setExplainability({
        inputsUsed: insight.inputsUsed,
        coveragePercent: insight.coveragePercent,
        timestamp: insight.timestamp,
        title: "Nemotron Portfolio Intelligence",
        aiInsight: insight,
      });
  };

  if (loading) return <HudCard className="p-4 animate-pulse text-[var(--muted)]">Loading AI insights…</HudCard>;
  if (error) return <HudCard className="p-4 text-amber-400 text-sm">Nemotron unavailable. Using fallback.</HudCard>;

  return (
    <HudCard className="p-4">
      <h3 className="text-sm font-semibold text-[var(--text)] mb-3">AI Portfolio Intelligence (Nemotron)</h3>
      {insight?.error && <p className="text-amber-400 text-xs mb-2">{insight.error}</p>}
      <ul className="space-y-2 text-sm text-[var(--muted)]">
        {(insight?.summaryBullets ?? []).map((b, i) => (
          <li key={i} className="flex gap-2">
            <span className="text-[var(--cyan)]">•</span>
            <span>{b}</span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={handleSelect} className="mt-3 text-xs text-[var(--cyan)] hover:underline">
        Show in Explainability
      </button>
    </HudCard>
  );
}
