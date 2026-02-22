"use client";

import { useState, useEffect } from "react";
import { getTaxReport, runScenarioSimulation, getNemotronInsights, getClaudeStrategy, ingestToPortfolioSnapshot } from "@/api/client";
import { useAppState } from "@/state/AppState";
import type { ScenarioInput, ScenarioResult, AiInsight } from "@/types";
import ScenarioPresetSelector from "@/components/simulate/ScenarioPresetSelector";
import ScenarioControls from "@/components/simulate/ScenarioControls";
import ScenarioSummaryCards from "@/components/simulate/ScenarioSummaryCards";
import TaxImpactByQuarterChart from "@/charts/TaxImpactByQuarterChart";
import NetProceedsOverTimeChart from "@/charts/NetProceedsOverTimeChart";
import HoldingsRemainingOverTimeChart from "@/charts/HoldingsRemainingOverTimeChart";
import SponsorTabs from "@/components/simulate/SponsorTabs";

const DEFAULT_INPUT: ScenarioInput = {
  preset: "sell_all",
  timeRangeMonths: 12,
  startDate: new Date().toISOString().slice(0, 10),
  horizonQuarters: 4,
  scheduleByQuarter: [25, 25, 25, 25],
  assetFilter: "all",
  selectedAssets: [],
  minimizeTax: true,
  maximizeProceeds: false,
  onlySellLongTermEligible: false,
};

export default function SimulatePage() {
  const [input, setInput] = useState<ScenarioInput>(DEFAULT_INPUT);
  const [portfolioAssets, setPortfolioAssets] = useState<string[]>([]);
  const [result, setResult] = useState<ScenarioResult | null>(null);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [claude, setClaude] = useState<AiInsight | null>(null);
  const [nemotron, setNemotron] = useState<AiInsight | null>(null);
  const [august, setAugust] = useState<AiInsight | null>(null);
  const [running, setRunning] = useState(false);

  const { walletData } = useAppState();

  const selectedAssets = input.selectedAssets ?? [];
  const needsTimeRange = input.preset !== "sell_all";
  const selectedAssetsValid =
    selectedAssets.length > 0 &&
    portfolioAssets.length > 0 &&
    selectedAssets.every((asset) => portfolioAssets.includes(asset));
  const hasRequiredFields =
    Boolean(input.preset) &&
    (!needsTimeRange || Boolean(input.timeRangeMonths)) &&
    Boolean(input.startDate) &&
    selectedAssetsValid;

  useEffect(() => {
    if (walletData) {
      const snapshot = ingestToPortfolioSnapshot(walletData);
      setPortfolioAssets(snapshot.holdings.map((h) => h.asset));
      return;
    }
    setPortfolioAssets([]);
  }, [walletData]);

  useEffect(() => {
    setInput((prev) => {
      const currentSelected = prev.selectedAssets ?? [];
      const filtered = currentSelected.filter((asset) => portfolioAssets.includes(asset));
      if (filtered.length === currentSelected.length) return prev;
      return {
        ...prev,
        selectedAssets: filtered,
        assetFilter: filtered.length > 0 ? "selected" : "all",
      };
    });
  }, [portfolioAssets]);

  useEffect(() => {
    if (!walletData?.accountDetails?.tokens?.length) {
      setValidationMessage("Connect and ingest a wallet first to run tax forecast simulation.");
      return;
    }
    if (!hasRequiredFields) {
      setValidationMessage(needsTimeRange
        ? "Please select a preset, time range, and at least one asset before running simulation."
        : "Please select a preset and at least one asset before running simulation.");
      return;
    }
    setValidationMessage(null);
  }, [walletData, hasRequiredFields, needsTimeRange]);

  const runSimulation = async () => {
    setRunError(null);
    if (!walletData?.accountDetails?.tokens?.length) {
      setValidationMessage("Connect and ingest a wallet first to run tax forecast simulation.");
      return;
    }
    if (!hasRequiredFields) {
      setValidationMessage(needsTimeRange
        ? "Please select a preset, time range, and at least one asset before running simulation."
        : "Please select a preset and at least one asset before running simulation.");
      return;
    }
    setRunning(true);
    try {
      const { result: res, claude: claudeFromApi, nemotron: nemotronFromApi, august: augustFromApi } = await runScenarioSimulation(input, walletData ?? undefined);
      setResult(res);
      setValidationMessage(null);
      if (claudeFromApi) setClaude(claudeFromApi);
      if (nemotronFromApi) setNemotron(nemotronFromApi);
      if (augustFromApi) setAugust(augustFromApi);
      const portfolio = ingestToPortfolioSnapshot(walletData);
      if (!claudeFromApi || !nemotronFromApi || !augustFromApi) {
        const taxReport = await getTaxReport();
        const [nemotronRes, claudeRes] = await Promise.all([
          getNemotronInsights(portfolio, res, []),
          getClaudeStrategy(res, taxReport),
        ]);
        if (!nemotronFromApi) setNemotron(nemotronRes);
        if (!claudeFromApi) setClaude(claudeRes);
        if (!augustFromApi) setAugust(nemotronRes);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Simulation failed. Please verify selected fields and try again.";
      setRunError(message);
    } finally {
      setRunning(false);
    }
  };

  // All chart data from result (simulate API schedule + tax engine by quarter)
  const byQuarter = result?.byQuarter ?? [];
  const quarterData = byQuarter.map((q) => {
    const netProceedsUsd = q.proceedsUsd - q.taxUsd;
    return {
      label: `Q${q.quarter}`,
      taxUsd: q.taxUsd,
      grossProceedsUsd: q.proceedsUsd,
      netProceedsUsd,
      realizedGainsUsd: q.salesUsd,
    };
  });
  const netProceedsData = byQuarter.map((q, i) => {
    const cumulativeGrossUsd = byQuarter.slice(0, i + 1).reduce((s, x) => s + x.proceedsUsd, 0);
    const cumulativeTaxUsd = byQuarter.slice(0, i + 1).reduce((s, x) => s + x.taxUsd, 0);
    return {
      period: `Q${q.quarter}`,
      cumulativeGrossUsd,
      cumulativeTaxUsd,
      cumulativeNetUsd: Math.max(0, cumulativeGrossUsd - cumulativeTaxUsd),
      cumulativeRealizedGainsUsd: byQuarter.slice(0, i + 1).reduce((s, x) => s + x.salesUsd, 0),
    };
  });
  const holdingsRemainingData = byQuarter.map((q, i) => ({
    period: `Q${q.quarter}`,
    holdingsRemainingUsd: q.holdingsRemainingUsd,
    cumulativeSoldUsd: byQuarter.slice(0, i + 1).reduce((s, x) => s + x.proceedsUsd, 0),
    cumulativeTaxUsd: byQuarter.slice(0, i + 1).reduce((s, x) => s + x.taxUsd, 0),
  }));

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)] font-[var(--font-orbitron)] uppercase tracking-[0.08em]">Simulate</h1>
        <p className="text-[var(--muted)] text-sm mt-1">Scenario builder and tax impact</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-3 space-y-4">
          <ScenarioPresetSelector
            value={input.preset ?? "sell_all"}
            onChange={(p) => {
              setInput((prev) => {
                if (p === "sell_all") {
                  return {
                    ...prev,
                    preset: p,
                    timeRangeMonths: 3,
                    horizonQuarters: 1,
                    startDate: new Date().toISOString().slice(0, 10),
                    selectedAssets: [...portfolioAssets],
                    assetFilter: portfolioAssets.length > 0 ? "selected" : "all",
                  };
                }
                return { ...prev, preset: p };
              });
              setResult(null);
              setRunError(null);
            }}
          />
          <ScenarioControls
            input={input}
            onChange={(u) => {
              setInput((prev) => ({ ...prev, ...u }));
              if ("timeRangeMonths" in u || "horizonQuarters" in u) setResult(null);
              setRunError(null);
            }}
            portfolioAssets={portfolioAssets}
          />
          <button
            type="button"
            onClick={runSimulation}
            disabled={running || Boolean(validationMessage)}
            className="w-full py-3.5 rounded-xl bg-[var(--cyan)]/20 text-[var(--cyan)] border border-[var(--borderCyan)] font-semibold hover:bg-[var(--cyan)]/30 hover:shadow-[0_0_24px_var(--glowCyan)] transition-all duration-200 disabled:opacity-50"
          >
            {running ? "Running…" : "Run simulation"}
          </button>
          {validationMessage && (
            <p className="text-xs text-amber-300">{validationMessage}</p>
          )}
          {runError && (
            <p className="text-xs text-red-300">{runError}</p>
          )}
        </div>
        <div className="xl:col-span-6 space-y-6">
          {result && (
            <>
              <ScenarioSummaryCards result={result} />
              <TaxImpactByQuarterChart data={quarterData} />
              <NetProceedsOverTimeChart data={netProceedsData} />
              <HoldingsRemainingOverTimeChart data={holdingsRemainingData} />
            </>
          )}
          {!result && !running && (
            <div className="rounded-xl border border-[var(--cardBorder)] bg-[var(--panel)] backdrop-blur-md p-10 text-center text-[var(--muted)] shadow-[0_0_20px_rgba(52,204,219,0.25),0_0_40px_rgba(52,204,219,0.12)]">
              Set options and click Run simulation to see results.
            </div>
          )}
        </div>
        <div className="xl:col-span-3">
          <SponsorTabs claude={claude} nemotron={nemotron} august={august} loading={running} />
        </div>
      </div>
    </div>
  );
}
