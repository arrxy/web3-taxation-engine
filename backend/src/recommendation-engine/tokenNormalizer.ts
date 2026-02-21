type RawToken = {
  symbol?: string;
  value?: number;
  valueUSD?: number;
};

type NormalizedToken = {
  symbol: string;
  valueUSD: number;
};

const BLACKLIST = [
  "raffle",
  "ticket",
  "airdrop",
  "claim",
  "access",
  "www",
  "http"
];

export function normalizeTokens(tokens: RawToken[]): NormalizedToken[] {
  if (!Array.isArray(tokens)) return [];

  return tokens
    .filter((token) => {
      if (!token?.symbol || typeof token.symbol !== "string") {
        return false;
      }

      const symbol = token.symbol.toLowerCase();

      return !BLACKLIST.some((word) => symbol.includes(word));
    })
    .map((token) => ({
      symbol: token.symbol!,
      valueUSD: token.valueUSD ?? 0
    }))
    .filter((t) => t.valueUSD > 0); // optional: drop zero-value
}