"use client";

import { useEffect, useState } from "react";
import { useAppState } from "@/state/AppState";
import { getPortfolioSnapshot, getTransactions, ingestToPortfolioSnapshot, ingestToTransactions } from "@/api/client";
import type { PortfolioSnapshot, Transaction } from "@/types";
import PortfolioValueCard from "@/components/portfolio/PortfolioValueCard";
import UnrealizedGainsCard from "@/components/portfolio/UnrealizedGainsCard";
import RealizedGainsYTDCard from "@/components/portfolio/RealizedGainsYTDCard";
import EstimatedTaxIfSellNowCard from "@/components/portfolio/EstimatedTaxIfSellNowCard";
import DataCoverageCard from "@/components/portfolio/DataCoverageCard";
import HoldingsTable from "@/components/portfolio/HoldingsTable";
import TransactionTimelineTable from "@/components/portfolio/TransactionTimelineTable";
import GainsOverTimeChart from "@/charts/GainsOverTimeChart";
import TaxableEventsBreakdownChart from "@/charts/TaxableEventsBreakdownChart";
import PortfolioCompositionChart from "@/charts/PortfolioCompositionChart";
import AIInsightsPanel from "@/components/portfolio/AIInsightsPanel";
import MetricDrilldownModal from "@/components/portfolio/MetricDrilldownModal";

export default function PortfolioPage() {
  const { walletData } = useAppState();
  const [snapshot, setSnapshot] = useState<PortfolioSnapshot | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [drilldown, setDrilldown] = useState<{ title: string; formula: string; txIds: string[] } | null>(null);

  useEffect(() => {
    if (walletData) {
      setSnapshot(ingestToPortfolioSnapshot(walletData));
      setTransactions(ingestToTransactions(walletData));
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const [p, t] = await Promise.all([getPortfolioSnapshot(), getTransactions()]);
        setSnapshot(p);
        setTransactions(t);
      } finally {
        setLoading(false);
      }
    })();
  }, [walletData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="text-[var(--muted)]">Loading portfolio…</div>
      </div>
    );
  }
  if (!snapshot) {
    return <div className="text-amber-400">Failed to load portfolio. Try uploading data first.</div>;
  }

  const totalValue = Number(snapshot.totalValueUsd) || 0;
  const totalCostBasis = snapshot.holdings.reduce((s, h) => s + h.costBasisUsd, 0);
  const unrealizedPct = totalCostBasis > 0 ? (snapshot.unrealizedGainsUsd / totalCostBasis) * 100 : undefined;
  const realizedYtd = Number(snapshot.realizedGainsYtdUsd) || 0;
  const unrealizedValue = Number(snapshot.unrealizedGainsUsd) ?? 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)] font-[var(--font-orbitron)] uppercase tracking-[0.08em]">Portfolio</h1>
          <p className="text-[var(--muted)] text-sm mt-1">Holdings, transactions, and tax metrics</p>
        </div>
        <p className="text-xs text-[var(--muted)] font-[var(--font-orbitron)] uppercase tracking-[0.09em]">Live Intelligence View</p>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-5 gap-4">
        <PortfolioValueCard value={totalValue} asOf={snapshot.asOf} />
        <UnrealizedGainsCard value={unrealizedValue} percent={unrealizedPct} />
        <RealizedGainsYTDCard value={realizedYtd} />
        <EstimatedTaxIfSellNowCard value={snapshot.estimatedTaxIfSellNowUsd} onDrilldown={() => setDrilldown({ title: "Est. tax (YTD)", formula: "FIFO realized gains (current year) × short-term/long-term rates", txIds: [] })} />
        <DataCoverageCard percent={snapshot.dataCoveragePercent} priced={snapshot.pricedCount} missing={snapshot.missingPriceCount} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-9 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <GainsOverTimeChart transactions={transactions} />
          <TaxableEventsBreakdownChart />
          <PortfolioCompositionChart holdings={snapshot.holdings} totalValueUsd={snapshot.totalValueUsd} />
        </div>
        <div className="xl:col-span-3">
          <AIInsightsPanel />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <HoldingsTable holdings={snapshot.holdings} />
        <TransactionTimelineTable transactions={transactions} />
      </div>

      {drilldown && (
        <MetricDrilldownModal
          title={drilldown.title}
          formula={drilldown.formula}
          linkedTxIds={drilldown.txIds}
          onClose={() => setDrilldown(null)}
        />
      )}
    </div>
  );
}
