export function simulateSellX(tokens: any[], percent: number) {
  const total = tokens.reduce((s, t) => s + t.valueUSD, 0)
  const sold = total * (percent / 100)

  return {
    scenario: "sell_x_percent",
    soldPercent: percent,
    portfolioValueUSD: total - sold,
    deltaFromCurrent: -sold
  }
}