/**
 * Crypto Tax Engine - Deterministic FIFO-based tax calculation engine
 * 
 * This module provides a production-quality TypeScript library for calculating
 * crypto tax obligations using FIFO (First-In, First-Out) lot accounting.
 * 
 * Key features:
 * - FIFO lot matching for sells and swaps
 * - Short-term vs long-term gain classification
 * - Tax estimation based on US tax rates
 * - Portfolio state cloning for scenario simulation
 * - Support for buy, sell, and swap transactions
 */

// Types
import type { UnifiedTransaction, TaxSummary } from "./types";
export type {
  UnifiedTransaction,
  Lot,
  MatchedLot,
  TaxSummary,
} from "./types";

export { TAX_RATES, LONG_TERM_THRESHOLD_DAYS } from "./types";

// Core classes
import { TransactionProcessor } from "./transactionProcessor";
import type { ProcessedTransaction } from "./transactionProcessor";
export { Portfolio } from "./portfolio";
export { TransactionProcessor } from "./transactionProcessor";
export type { ProcessedTransaction } from "./transactionProcessor";

// Utilities
export {
  createLot,
  getCostBasisPerUnit,
  reduceLot,
  cloneLot,
} from "./lot";

export { matchSellFIFO } from "./fifo";

import { calculateTaxSummaryWithHoldings } from "./taxCalculator";
export {
  calculateTaxSummary,
  calculateTaxSummaryWithHoldings,
  aggregateMatchedLotsByAsset,
  calculateTaxSummaryForYear,
  calculateTaxSummaryForQuarter,
} from "./taxCalculator";
export type { TaxSummaryForYear } from "./taxCalculator";

/**
 * Main entry point: Process transactions and calculate tax summary
 *
 * @param transactions - Array of normalized transactions (must be pre-sorted or will be sorted internally)
 * @returns Tax summary with realized gains, tax estimates, and remaining holdings
 */
export function processTransactionsAndCalculateTax(
  transactions: UnifiedTransaction[]
): TaxSummary {
  const processor = new TransactionProcessor();
  const processed = processor.processTransactions(transactions);
  const portfolio = processor.getPortfolio();
  const remainingHoldings = portfolio.getRemainingHoldings();

  return calculateTaxSummaryWithHoldings(processed, remainingHoldings);
}

/**
 * Process all transactions and return the list of processed transactions (with matched lots).
 * Use with calculateTaxSummaryForYear() to get estimated tax for the current fiscal year.
 */
export function processTransactionsAndGetProcessed(
  transactions: UnifiedTransaction[]
): ProcessedTransaction[] {
  const processor = new TransactionProcessor();
  return processor.processTransactions(transactions);
}
