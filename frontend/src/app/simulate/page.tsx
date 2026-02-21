"use client";

import { useState, useEffect } from "react";
import { getPortfolioSnapshot, getTaxReport, runScenarioSimulation, getNemotronInsights, getClaudeStrategy, getAugustCompliance, getTrueMarketsPrices } from "@/api/client";
import type { ScenarioInput, ScenarioResult, AiInsight } from "@/types";
import ScenarioPresetSelector from "@/components/simulate/ScenarioPresetSelector";
import ScenarioControls from "@/components/simulate/ScenarioControls";
import ScenarioSummaryCards from "@/components/simulate/ScenarioSummaryCards";
import TaxImpactByQuarterChart from "@/charts/TaxImpactByQuarterChart";
import NetProceedsOverTimeChart from "@/charts/NetProceedsOverTimeChart";
import HoldingsRemainingOverTimeChart from "@/charts/HoldingsRemainingOverTimeChart";
import PriceHistoryAndProjectionChart from "@/charts/PriceHistoryAndProjectionChart";
import SponsorTabs from "@/components/simulate/SponsorTabs";

const DEFAULT_INPUT: ScenarioInput = {
  preset: "sell_now",
  startDate: new Date().toISOString().slice(0, 10),
  horizonQuarters: 4,
  scheduleByQuarter: [25, 25, 25, 25],
  assetFilter: "all",
  minimizeTax: true,
  maximizeProceeds: false,
  onlySellLongTermEligible: false,
};

export default function SimulatePage() {
  const [input, setInput] = useState<ScenarioInput>(DEFAULT_INPUT);
  const [result, setResult] = useState<ScenarioResult | null>(null);
  const [claude, setClaude] = useState<AiInsight | null>(null);
  const [nemotron, setNemotron] = useState<AiInsight | null>(null);
  const [august, setAugust] = useState<AiInsight | null>(null);
  type PricePoint = { date: string; history?: number; projection?: number };
  const [priceData, setPriceData] = useState<PricePoint[]>([]);
  const [running, setRunning] = useState(false);

  const runSimulation = async () => {
    setRunning(true);
    try {
      const res = await runScenarioSimulation(input);
      setResult(res);
      const portfolio = await getPortfolioSnapshot();
      const taxReport = await getTaxReport();
      const [nemotronRes, claudeRes, augustRes] = await Promise.all([
        getNemotronInsights(portfolio, res, []),
        getClaudeStrategy(res, taxReport),
        getAugustCompliance(portfolio, []),
      ]);
      setNemotron(nemotronRes);
      setClaude(claudeRes);
      setAugust(augustRes);
      const assets = portfolio.holdings.map((h) => h.asset).filter((a) => a !== "USDC");
      try {
        const prices = await getTrueMarketsPrices(
          { from: new Date(Date.now() - 30 * 86400000).toISOString(), to: new Date().toISOString() },
          assets
        );
        const byDate: Record<string, number> = {};
        prices.filter((p) => p.asset === "SOL").forEach((p) => { byDate[p.date] = p.priceUsd; });
        const sorted = Object.entries(byDate).sort((a, b) => a[0].localeCompare(b[0]));
        const series: PricePoint[] = sorted.slice(-14).map(([date, v]) => ({ date: date.slice(5), history: v }));
        const last = series[series.length - 1]?.history ?? 140;
        for (let i = 1; i <= 4; i++) series.push({ date: `+${i}Q`, projection: last * (1 + 0.02 * i) });
        setPriceData(series);
      } catch {
        setPriceData([
          { date: "01-01", history: 138 },
          { date: "01-08", history: 142 },
          { date: "01-15", history: 140 },
          { date: "01-22", history: 145 },
          { date: "02-01", projection: 148 },
          { date: "+1Q", projection: 152 },
          { date: "+2Q", projection: 155 },
        ]);
      }
    } finally {
      setRunning(false);
    }
  };

  const quarterData = result?.byQuarter?.map((q) => ({
    label: `Q${q.quarter}`,
    taxUsd: q.taxUsd,
    proceedsUsd: q.proceedsUsd,
  })) ?? [];
  const netProceedsData = result?.byQuarter?.map((q, i) => ({
    period: `Q${q.quarter}`,
    value: result.byQuarter.slice(0, i + 1).reduce((s, x) => s + x.proceedsUsd, 0),
  })) ?? [];
  const holdingsRemainingData = result?.byQuarter?.map((q) => ({ period: `Q${q.quarter}`, value: q.holdingsRemainingUsd })) ?? [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)] font-[var(--font-orbitron)] uppercase tracking-[0.08em]">Simulate</h1>
        <p className="text-[var(--muted)] text-sm mt-1">Scenario builder and tax impact</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-3 space-y-4">
          <ScenarioPresetSelector value={input.preset ?? "sell_now"} onChange={(p) => setInput({ ...input, preset: p })} />
          <ScenarioControls input={input} onChange={(u) => setInput({ ...input, ...u })} />
          <button
            type="button"
            onClick={runSimulation}
            disabled={running}
            className="w-full py-3.5 rounded-xl bg-[var(--cyan)]/20 text-[var(--cyan)] border border-[var(--borderCyan)] font-semibold hover:bg-[var(--cyan)]/30 hover:shadow-[0_0_24px_var(--glowCyan)] transition-all duration-200 disabled:opacity-50"
          >
            {running ? "Running…" : "Run simulation"}
          </button>
        </div>
        <div className="xl:col-span-6 space-y-6">
          {result && (
            <>
              <ScenarioSummaryCards result={result} />
              <TaxImpactByQuarterChart data={quarterData} />
              <NetProceedsOverTimeChart data={netProceedsData} />
              <HoldingsRemainingOverTimeChart data={holdingsRemainingData} />
              {priceData.length > 0 && <PriceHistoryAndProjectionChart data={priceData} />}
            </>
          )}
          {!result && !running && (
            <div className="rounded-xl border border-[var(--cardBorder)] bg-[var(--panel)] backdrop-blur-md p-10 text-center text-[var(--muted)] shadow-[0_0_20px_rgba(52,204,219,0.25),0_0_40px_rgba(52,204,219,0.12)]">
              Set options and click Run simulation to see results.
            </div>
          )}
        </div>
        <div className="xl:col-span-3">
          <SponsorTabs claude={claude} nemotron={nemotron} august={august} />
        </div>
      </div>
    </div>
  );
}
