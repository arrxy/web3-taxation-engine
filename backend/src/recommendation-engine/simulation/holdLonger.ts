type Token = {
  symbol: string;
  valueUSD: number;
};

type MarketToken = {
  symbol: string;

  // optional analytics (future)
  trendScore?: number;
  volatility?: number;

  // optional raw market data (CoinGecko)
  price?: number;
};

type MarketSnapshot = {
  tokens: MarketToken[];
} | null;

const DEFAULT_TREND = 0.05;      // 5% annual
const DEFAULT_VOLATILITY = 0.4;  // conservative

export function simulateHoldLonger(
  tokens: Token[],
  market: MarketSnapshot
) {
  const months = [3, 6, 9, 12];

  const marketMap = new Map<string, MarketToken>();

  // ✅ only build market map if market exists
  if (market?.tokens) {
    for (const t of market.tokens) {
      if (t?.symbol) {
        marketMap.set(t.symbol.toUpperCase(), t);
      }
    }
  }

  const projections = tokens.map((token) => {
    const marketToken = marketMap.get(token.symbol.toUpperCase());

    const trend =
      marketToken?.trendScore ?? DEFAULT_TREND;

    const volatility =
      marketToken?.volatility ?? DEFAULT_VOLATILITY;

    const tokenProjections = months.map((m) => {
      const growthFactor = 1 + trend * (m / 12);
      const expected = token.valueUSD * growthFactor;

      return {
        months: m,
        expectedValueUSD: round(expected),
        low: round(expected * (1 - volatility * 0.3)),
        high: round(expected * (1 + volatility * 0.3))
      };
    });

    return {
      symbol: token.symbol,
      projections: tokenProjections
    };
  });

  const portfolio = months.map((m) => {
    const total = projections.reduce((sum, t) => {
      const p = t.projections.find(p => p.months === m);
      return sum + (p?.expectedValueUSD ?? 0);
    }, 0);

    return {
      months: m,
      expectedValueUSD: round(total)
    };
  });

  return {
    scenario: "hold_longer",
    tokens: projections,
    portfolio
  };
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}