// src/recommendation-engine/tokenNormalizer.ts

type RawToken = {
  chainId: string;
  tokenAddress: string;
  balance: number;
  priceCurrentUSD: number;
  valueCurrentUSD: number;
};

export function normalizeTokens(tokens: RawToken[]) {
  if (!Array.isArray(tokens)) return [];

  return tokens
    .filter(t => t.valueCurrentUSD > 0)
    .map(t => ({
      symbol: resolveSymbol(t.tokenAddress, t.chainId),
      valueUSD: t.valueCurrentUSD,
      chain: t.chainId,
      address: t.tokenAddress
    }));
}

/**
 * Minimal symbol resolver
 * (can be replaced by registry / CoinGecko later)
 */
function resolveSymbol(address: string, chain: string): string {
  if (chain === "solana") {
    if (address === "So11111111111111111111111111111111111111112") return "SOL";
    if (address === "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v") return "USDC";
  }

  // fallback for unknown / memecoins
  return address.slice(0, 6).toUpperCase();
}