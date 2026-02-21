export function simulateSellAll(tokens: any[]) {
  const total = tokens.reduce((s, t) => s + t.valueUSD, 0)

  return {
    scenario: "sell_all_today",
    portfolioValueUSD: total,
    deltaFromCurrent: 0
  }
}