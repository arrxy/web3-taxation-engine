export function buildAISummary(
  behavior: any,
  scenarioResult: any,
  tokens: any[]
) {
  return {
    portfolio_summary: {
      num_assets: tokens.length,
      total_value_usd: tokens.reduce(
        (sum, t) => sum + t.valueUSD,
        0
      ),
      assets: tokens.map(t => ({
        symbol: t.symbol,
        valueUSD: t.valueUSD
      }))
    },
    behavior_summary: {
      total_trades: behavior.totalTrades ?? 0,
      buys: behavior.buyCount ?? 0,
      sells: behavior.sellCount ?? 0,
      swaps: behavior.swapCount ?? 0
    },
    scenario: scenarioResult
  };
}