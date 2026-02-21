export function buildAISummary(
  behavior: any,
  scenarioResult: any,
  market?: any
) {
  return {
    portfolio_summary: {
      num_assets: scenarioResult.assets?.length ?? 0,
      total_value_usd: scenarioResult.totalValueUSD,
      concentration_ratio: scenarioResult.concentrationRatio
    },
    behavior_summary: {
      num_trades: behavior.totalTrades,
      buy_ratio: behavior.buyRatio,
      sell_ratio: behavior.sellRatio,
      swap_ratio: behavior.swapRatio,
      trading_style: behavior.style
    },
    scenario: {
      type: scenarioResult.type,
      projections: scenarioResult.projections ?? null,
      net_value_usd: scenarioResult.netValueUSD
    }
  };
}