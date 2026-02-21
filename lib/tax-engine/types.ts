/**
 * Unified transaction schema for normalized crypto transactions
 * This is the input contract for the tax engine
 */
export interface UnifiedTransaction {
  id: string;
  timestamp: string; // ISO 8601 format
  source: "binance" | "phantom" | "jupiter";
  txType: "buy" | "sell" | "swap";
  assetIn?: string;     // e.g. "SOL" (for sell or swap)
  assetOut?: string;   // e.g. "USDC" (for buy or swap)
  amountIn?: number;
  amountOut?: number;
  priceUsd: number;     // price at time of transaction
  feeUsd?: number;
}

/**
 * Lot represents a purchase of an asset with cost basis
 */
export interface Lot {
  asset: string;
  amount: number;
  costBasisUsd: number;
  timestamp: string; // ISO 8601 format
}

/**
 * Result of matching a sell against lots using FIFO
 */
export interface MatchedLot {
  lot: Lot;
  amountMatched: number;
  gainUsd: number;
  holdingPeriodDays: number;
  isShortTerm: boolean;
}

/**
 * Tax summary output contract
 */
export interface TaxSummary {
  totalTransactions: number;
  realizedGainsUsd: number;
  shortTermGainsUsd: number;
  longTermGainsUsd: number;
  estimatedTaxUsd: number;
  remainingHoldings: Record<string, number>;
}

/**
 * Tax rates for hackathon MVP
 */
export const TAX_RATES = {
  shortTerm: 0.35,
  longTerm: 0.15,
} as const;

/**
 * Days threshold for long-term vs short-term capital gains
 */
export const LONG_TERM_THRESHOLD_DAYS = 365;
