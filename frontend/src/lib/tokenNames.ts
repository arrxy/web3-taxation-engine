/**
 * Map (chainId, tokenAddress) to display symbol/name.
 * Key: "chainId:tokenAddress" (lowercase for consistency).
 */

const TOKEN_BY_CHAIN_AND_ADDRESS: Record<string, string> = {
  // ----- Solana -----
  "solana:So11111111111111111111111111111111111111112": "SOL",
  "solana:EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v": "USDC",
  "solana:Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB": "USDT",
  "solana:7kbnvuGBxxj8AG9qp8Scn56muWGaRaFqxg1FsRp3PaFT": "UXD",
  "solana:JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN": "JUP",
  "solana:DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263": "BONK",
  "solana:EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm": "WIF",
  "solana:HhJpBhRRn4g56VsyLuT8DL5Bv31HkXqsrahTTUCZeZg4": "PYTH",
  "solana:Grass7B4RdKfBCjTKgSqnXkqjwiGvQyFbuSCUJr3XXjs": "GRASS",
  "solana:rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof": "RENDER",
  "solana:4LLbsb5ReP3yEtYzmXewyGjcir5uXtKFURtaEUVC2AHs": "W",
  "solana:2MaFszzCmpJqYPjVXsNytmiHfgckWbtBVq4WSoxjVGkf": "BOME",
  "solana:7atgF8KQo4wJrD5ATGX7t1V2zVvykPJbFfNeVf1icFv1": "MOODENG",

  // ----- EVM (ethereum mainnet and L2s, common contract addresses) -----
  "evm:0x0000000000000000000000000000000000000000": "ETH",
  "ethereum:0x0000000000000000000000000000000000000000": "ETH",
  "ethereum:0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2": "WETH",
  "ethereum:0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48": "USDC",
  "ethereum:0xdAC17F958D2ee523a2206206994597C13D831ec7": "USDT",
  "ethereum:0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599": "WBTC",
  "polygon:0x0000000000000000000000000000000000000000": "MATIC",
  "polygon:0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270": "WMATIC",
  "polygon:0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174": "USDC",
  "arbitrum:0x0000000000000000000000000000000000000000": "ETH",
  "arbitrum:0x82aF49447D8a07e3bd95BD0d56f35241523fBab1": "WETH",
  "arbitrum:0xaf88d065e77c8cC2239327C5EDb3A432268e5831": "USDC",
  "optimism:0x0000000000000000000000000000000000000000": "ETH",
  "optimism:0x4200000000000000000000000000000000000006": "WETH",
  "optimism:0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85": "USDC",
  "base:0x0000000000000000000000000000000000000000": "ETH",
  "base:0x4200000000000000000000000000000000000006": "WETH",
  "base:0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913": "USDC",
};

function key(chainId: string, tokenAddress: string): string {
  const chain = (chainId ?? "").toLowerCase();
  const addr = (tokenAddress ?? "").trim();
  return `${chain}:${addr}`;
}

/** Resolve display name for a token from chainId + tokenAddress; fallback to truncated address. */
export function getAssetName(chainId: string, tokenAddress: string): string {
  if (!tokenAddress) return "";
  const k = key(chainId, tokenAddress);
  const symbol = TOKEN_BY_CHAIN_AND_ADDRESS[k];
  if (symbol) return symbol;
  if (tokenAddress.length <= 10) return tokenAddress;
  return tokenAddress.slice(0, 6) + "…" + tokenAddress.slice(-4);
}
