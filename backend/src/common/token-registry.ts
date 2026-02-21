// token-registry.ts

export interface TokenMeta {
  id: string;
  decimals?: number;
}

export const TOKEN_REGISTRY: Record<string, TokenMeta> = {

  // ===== Layer 1 Native =====
  ETH: { id: 'ethereum' },
  MATIC: { id: 'matic-network' },
  BNB: { id: 'binancecoin' },
  AVAX: { id: 'avalanche-2' },
  SOL: { id: 'solana' },

  // ===== Stablecoins =====
  USDC: { id: 'usd-coin' },
  USDT: { id: 'tether' },
  DAI: { id: 'dai' },
  BUSD: { id: 'binance-usd' },
  TUSD: { id: 'true-usd' },
  FRAX: { id: 'frax' },

  // ===== Wrapped =====
  WETH: { id: 'weth' },
  WBTC: { id: 'wrapped-bitcoin' },
  WBNB: { id: 'wbnb' },
  WSOL: { id: 'solana' },

  // ===== Bluechips =====
  LINK: { id: 'chainlink' },
  UNI: { id: 'uniswap' },
  AAVE: { id: 'aave' },
  MKR: { id: 'maker' },
  CRV: { id: 'curve-dao-token' },
  SNX: { id: 'havven' },
  COMP: { id: 'compound-governance-token' },
  LDO: { id: 'lido-dao' },
  ARB: { id: 'arbitrum' },
  OP: { id: 'optimism' },
  SUSHI: { id: 'sushi' },
  BAL: { id: 'balancer' },

  // ===== Solana Ecosystem =====
  RAY: { id: 'raydium' },
  BONK: { id: 'bonk' },
  JUP: { id: 'jupiter-exchange-solana' },
  PYTH: { id: 'pyth-network' },
  ORCA: { id: 'orca' },
  SAMO: { id: 'samoyedcoin' },

  // ===== Base Ecosystem =====
  PRIME: { id: 'prime' },
  DEGEN: { id: 'degen-base' },

  // ===== Meme majors =====
  DOGE: { id: 'dogecoin' },
  SHIB: { id: 'shiba-inu' },
  PEPE: { id: 'pepe' },

};