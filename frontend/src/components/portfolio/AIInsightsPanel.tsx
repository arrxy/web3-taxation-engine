"use client";

import { useEffect, useState } from "react";
import { useAppState } from "@/state/AppState";
import { getNemotronInsights, getPortfolioSnapshot, ingestToPortfolioSnapshot } from "@/api/client";
import type { AiInsight } from "@/types";
import HudCard from "@/components/ui/HudCard";

export default function AIInsightsPanel() {
  const { walletData } = useAppState();
  const [insight, setInsight] = useState<AiInsight | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const portfolio = walletData
          ? ingestToPortfolioSnapshot(walletData)
          : await getPortfolioSnapshot();
        const result = await getNemotronInsights(portfolio, null, []);
        if (!cancelled) setInsight(result);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [walletData]);

  const bullets = insight?.summaryBullets ?? [];

  if (loading) return <HudCard className="p-4 animate-pulse text-[var(--muted)] min-h-[180px]">Loading AI insights…</HudCard>;
  if (error) return <HudCard className="p-4 text-amber-400 text-sm min-h-[180px]">AI insights unavailable. Using fallback.</HudCard>;

  return (
    <HudCard className="p-4 flex flex-col min-h-[180px] max-h-[320px] h-full">
      <h3 className="text-base font-semibold text-[var(--text)] mb-3 shrink-0">AI Portfolio Intelligence</h3>
      {insight?.error && <p className="text-amber-400 text-xs mb-2 shrink-0">{insight.error}</p>}
      <div
        className="w-full shrink-0 overflow-y-auto overflow-x-hidden pr-1"
        style={{ height: "200px", WebkitOverflowScrolling: "touch" }}
      >
        <ul className="space-y-2 text-sm text-[var(--muted)]">
          {bullets.map((b, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-[var(--cyan)] shrink-0">•</span>
              <span>{b}</span>
            </li>
          ))}
        </ul>
      </div>
    </HudCard>
  );
}
