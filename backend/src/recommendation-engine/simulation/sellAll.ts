type Token = {
  symbol: string;
  valueUSD: number;
};
export function simulateSellAll(
  tokens: Token[]
) {
  const total = tokens.reduce((s, t) => s + t.valueUSD, 0);

  return {
    scenario: "sell_over_time",
    portfolioValueUSD: round(total),
    deltaFromCurrent: 0
  };
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}