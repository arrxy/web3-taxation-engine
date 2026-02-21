import type { UnifiedTransaction } from "./types";
import { Portfolio } from "./portfolio";
import { createLot } from "./lot";
import { matchSellFIFO } from "./fifo";
import type { MatchedLot } from "./types";

/**
 * Processed transaction result containing matched lots for sells/swaps
 */
export interface ProcessedTransaction {
  transaction: UnifiedTransaction;
  matchedLots: MatchedLot[];
}

/**
 * Transaction processor that maintains portfolio state and processes transactions
 */
export class TransactionProcessor {
  private portfolio: Portfolio;
  private processedTransactions: ProcessedTransaction[];

  constructor(portfolio?: Portfolio) {
    this.portfolio = portfolio ? portfolio.clone() : new Portfolio();
    this.processedTransactions = [];
  }

  /**
   * Processes a single transaction and updates portfolio state
   */
  processTransaction(transaction: UnifiedTransaction): ProcessedTransaction {
    const matchedLots: MatchedLot[] = [];

    switch (transaction.txType) {
      case "buy":
        this.processBuy(transaction);
        break;

      case "sell":
        matchedLots.push(...this.processSell(transaction));
        break;

      case "swap":
        matchedLots.push(...this.processSwap(transaction));
        break;

      default:
        throw new Error(`Unknown transaction type: ${(transaction as any).txType}`);
    }

    const processed: ProcessedTransaction = {
      transaction,
      matchedLots,
    };

    this.processedTransactions.push(processed);
    return processed;
  }

  /**
   * Processes multiple transactions in chronological order
   */
  processTransactions(transactions: UnifiedTransaction[]): ProcessedTransaction[] {
    // Sort transactions chronologically by timestamp
    const sortedTransactions = [...transactions].sort((a, b) => {
      return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
    });

    // Process each transaction sequentially
    const results: ProcessedTransaction[] = [];
    for (const transaction of sortedTransactions) {
      results.push(this.processTransaction(transaction));
    }

    return results;
  }

  /**
   * Processes a BUY transaction - creates a new lot
   */
  private processBuy(transaction: UnifiedTransaction): void {
    if (!transaction.assetOut) {
      throw new Error("Buy transaction must have assetOut");
    }
    if (transaction.amountOut === undefined || transaction.amountOut <= 0) {
      throw new Error(`Buy transaction must have positive amountOut, got ${transaction.amountOut}`);
    }

    // Cost basis is the USD value spent (amountOut * priceUsd)
    // For buys, priceUsd represents the price per unit of assetOut
    const costBasisUsd = transaction.amountOut * transaction.priceUsd;
    
    // If there's a fee, add it to the cost basis
    const totalCostBasis = costBasisUsd + (transaction.feeUsd || 0);

    const lot = createLot(
      transaction.assetOut,
      transaction.amountOut,
      totalCostBasis,
      transaction.timestamp
    );

    this.portfolio.addLot(lot);
  }

  /**
   * Processes a SELL transaction - matches against lots using FIFO
   */
  private processSell(transaction: UnifiedTransaction): MatchedLot[] {
    if (!transaction.assetIn) {
      throw new Error("Sell transaction must have assetIn");
    }
    if (transaction.amountIn === undefined || transaction.amountIn <= 0) {
      throw new Error(`Sell transaction must have positive amountIn, got ${transaction.amountIn}`);
    }

    // For sells, priceUsd represents the price per unit of assetIn
    const sellPricePerUnit = transaction.priceUsd;

    // Match the sell against lots using FIFO
    const matchedLots = matchSellFIFO(
      this.portfolio,
      transaction.assetIn,
      transaction.amountIn,
      sellPricePerUnit,
      transaction.timestamp
    );

    return matchedLots;
  }

  /**
   * Processes a SWAP transaction - treats as sell + buy
   * Swaps are ALWAYS taxable events
   */
  private processSwap(transaction: UnifiedTransaction): MatchedLot[] {
    if (!transaction.assetIn) {
      throw new Error("Swap transaction must have assetIn");
    }
    if (!transaction.assetOut) {
      throw new Error("Swap transaction must have assetOut");
    }
    if (transaction.amountIn === undefined || transaction.amountIn <= 0) {
      throw new Error(`Swap transaction must have positive amountIn, got ${transaction.amountIn}`);
    }
    if (transaction.amountOut === undefined || transaction.amountOut <= 0) {
      throw new Error(`Swap transaction must have positive amountOut, got ${transaction.amountOut}`);
    }

    const matchedLots: MatchedLot[] = [];

    // Step 1: SELL assetIn (taxable event)
    // For swaps, priceUsd represents the price per unit of assetIn at the time of swap
    const sellPricePerUnit = transaction.priceUsd;
    const sellMatchedLots = matchSellFIFO(
      this.portfolio,
      transaction.assetIn,
      transaction.amountIn,
      sellPricePerUnit,
      transaction.timestamp
    );
    matchedLots.push(...sellMatchedLots);

    // Step 2: BUY assetOut (creates new lot with cost basis = USD value received)
    // The USD value received is amountIn * priceUsd (value of what we sold)
    // For the buy, we use the USD value as the cost basis
    const usdValueReceived = transaction.amountIn * transaction.priceUsd;
    // Subtract fees if present
    const costBasisUsd = usdValueReceived - (transaction.feeUsd || 0);

    const lot = createLot(
      transaction.assetOut,
      transaction.amountOut,
      costBasisUsd,
      transaction.timestamp
    );

    this.portfolio.addLot(lot);

    return matchedLots;
  }

  /**
   * Gets the current portfolio state
   */
  getPortfolio(): Portfolio {
    return this.portfolio.clone();
  }

  /**
   * Gets all processed transactions
   */
  getProcessedTransactions(): ProcessedTransaction[] {
    return [...this.processedTransactions];
  }

  /**
   * Clones the processor for scenario simulation
   */
  clone(): TransactionProcessor {
    const cloned = new TransactionProcessor(this.portfolio);
    cloned.processedTransactions = this.processedTransactions.map((pt) => ({
      transaction: { ...pt.transaction },
      matchedLots: pt.matchedLots.map((ml) => ({ ...ml, lot: { ...ml.lot } })),
    }));
    return cloned;
  }
}
