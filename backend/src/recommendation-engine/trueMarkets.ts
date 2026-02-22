import axios from "axios";

const BASE_URL = "https://api.coingecko.com/api/v3";

const SYMBOL_MAP: Record<string, string> = {
  ETH: "ethereum",
  BTC: "bitcoin",
  MATIC: "matic-network",
  USDC: "usd-coin"
};

type MarketToken = {
  symbol: string;
  price: number;
};

export async function fetchMarketSnapshot(
  symbols: string[]
): Promise<MarketToken[]> {
  const ids = symbols
    .map(s => SYMBOL_MAP[s.toUpperCase()])
    .filter(Boolean)
    .join(",");

  if (!ids) return [];

  const res = await axios.get(`${BASE_URL}/simple/price`, {
    params: {
      ids,
      vs_currencies: "usd"
    }
  });

  return Object.entries(res.data)
    .map(([id, value]: any) => {
      const symbol = reverseLookup(id);
      if (!symbol) return null; // 🚫 drop unknown mappings

      return {
        symbol,              // ✅ guaranteed string
        price: value.usd
      };
    })
    .filter((t): t is MarketToken => t !== null); // ✅ type guard
}

function reverseLookup(id: string): string | undefined {
  return Object.entries(SYMBOL_MAP).find(
    ([, v]) => v === id
  )?.[0];
}