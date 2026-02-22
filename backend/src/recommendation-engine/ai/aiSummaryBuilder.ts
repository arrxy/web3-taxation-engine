/** Optional context from frontend: tax/gains and per-holding unrealized gains, cost basis, acquisition date */
function mergePortfolioContext(
  tokens: any[],
  portfolioSummary?: any
) {
  const base = {
    num_assets: tokens.length,
    total_value_usd: tokens.reduce((sum: number, t: any) => sum + t.valueUSD, 0),
    assets: tokens.map((t: any) => ({
      symbol: t.symbol,
      valueUSD: t.valueUSD,
    })),
  };

  if (!portfolioSummary?.holdings?.length) return base;

  type HoldingShape = {
    asset?: string;
    costBasisUsd?: number;
    unrealizedGainUsd?: number;
    unrealizedGainPercent?: number;
    acquisitionDate?: string;
  };
  const bySymbol = new Map<string, HoldingShape>(
    (portfolioSummary.holdings || []).map((h: HoldingShape) => [h.asset?.toUpperCase?.() ?? h.asset ?? "", h])
  );
  return {
    ...base,
    total_value_usd: portfolioSummary.totalValueUsd ?? base.total_value_usd,
    unrealized_gains_usd: portfolioSummary.unrealizedGainsUsd,
    realized_gains_ytd_usd: portfolioSummary.realizedGainsYtdUsd,
    estimated_tax_ytd_usd: portfolioSummary.estimatedTaxYtdUsd,
    effective_rate_percent: portfolioSummary.effectiveRatePercent,
    assets: tokens.map((t: any) => {
      const sym = (t.symbol || "").toUpperCase();
      const h = bySymbol.get(sym);
      if (!h) return { symbol: t.symbol, valueUSD: t.valueUSD };
      return {
        symbol: t.symbol,
        valueUSD: t.valueUSD,
        cost_basis_usd: h.costBasisUsd,
        unrealized_gain_usd: h.unrealizedGainUsd,
        unrealized_gain_percent: h.unrealizedGainPercent,
        acquisition_date: h.acquisitionDate,
      };
    }),
  };
}

export function buildAISummary(
  behavior: any,
  scenarioResult: any,
  tokens: any[],
  portfolioSummary?: any,
  selectedAssetSymbols?: string[]
) {
  return {
    portfolio_summary: mergePortfolioContext(tokens, portfolioSummary),
    behavior_summary: {
      total_trades: behavior.totalTrades ?? 0,
      buys: behavior.buyCount ?? 0,
      sells: behavior.sellCount ?? 0,
      swaps: behavior.swapCount ?? 0,
    },
    scenario: scenarioResult,
    ...(Array.isArray(selectedAssetSymbols) && selectedAssetSymbols.length > 0
      ? { selected_assets_for_scenario: selectedAssetSymbols }
      : {}),
  };
}