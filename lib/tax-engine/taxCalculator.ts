import type { TaxSummary, MatchedLot } from "./types";
import { TAX_RATES } from "./types";
import type { ProcessedTransaction } from "./transactionProcessor";

/**
 * Calculates tax summary from processed transactions
 */
export function calculateTaxSummary(
  processedTransactions: ProcessedTransaction[]
): TaxSummary {
  let shortTermGainsUsd = 0;
  let longTermGainsUsd = 0;

  // Aggregate gains from all matched lots
  for (const processed of processedTransactions) {
    for (const matchedLot of processed.matchedLots) {
      if (matchedLot.isShortTerm) {
        shortTermGainsUsd += matchedLot.gainUsd;
      } else {
        longTermGainsUsd += matchedLot.gainUsd;
      }
    }
  }

  const realizedGainsUsd = shortTermGainsUsd + longTermGainsUsd;
  const estimatedTaxUsd =
    shortTermGainsUsd * TAX_RATES.shortTerm +
    longTermGainsUsd * TAX_RATES.longTerm;

  return {
    totalTransactions: processedTransactions.length,
    realizedGainsUsd,
    shortTermGainsUsd,
    longTermGainsUsd,
    estimatedTaxUsd,
    remainingHoldings: {}, // Will be populated by caller with portfolio state
  };
}

/**
 * Calculates tax summary with remaining holdings from portfolio
 */
export function calculateTaxSummaryWithHoldings(
  processedTransactions: ProcessedTransaction[],
  remainingHoldings: Record<string, number>
): TaxSummary {
  const summary = calculateTaxSummary(processedTransactions);
  summary.remainingHoldings = { ...remainingHoldings };
  return summary;
}

/**
 * Aggregates matched lots by asset for analysis
 */
export function aggregateMatchedLotsByAsset(
  processedTransactions: ProcessedTransaction[]
): Record<string, MatchedLot[]> {
  const aggregated: Record<string, MatchedLot[]> = {};

  for (const processed of processedTransactions) {
    for (const matchedLot of processed.matchedLots) {
      const asset = matchedLot.lot.asset;
      if (!aggregated[asset]) {
        aggregated[asset] = [];
      }
      aggregated[asset].push(matchedLot);
    }
  }

  return aggregated;
}

/**
 * Tax summary for a single year (e.g. current fiscal/calendar year)
 */
export interface TaxSummaryForYear {
  realizedGainsUsd: number;
  shortTermGainsUsd: number;
  longTermGainsUsd: number;
  estimatedTaxUsd: number;
}

/**
 * Calculates tax summary for transactions that occurred in the given calendar year.
 * Use this for "Est. tax (YTD)" by passing the current year.
 */
export function calculateTaxSummaryForYear(
  processedTransactions: ProcessedTransaction[],
  year: number
): TaxSummaryForYear {
  const yearStart = new Date(year, 0, 1).getTime();
  const yearEnd = new Date(year, 11, 31, 23, 59, 59, 999).getTime();

  let shortTermGainsUsd = 0;
  let longTermGainsUsd = 0;

  for (const processed of processedTransactions) {
    const txTime = new Date(processed.transaction.timestamp).getTime();
    if (txTime < yearStart || txTime > yearEnd) continue;

    for (const matchedLot of processed.matchedLots) {
      if (matchedLot.isShortTerm) {
        shortTermGainsUsd += matchedLot.gainUsd;
      } else {
        longTermGainsUsd += matchedLot.gainUsd;
      }
    }
  }

  const realizedGainsUsd = shortTermGainsUsd + longTermGainsUsd;
  const estimatedTaxUsd =
    shortTermGainsUsd * TAX_RATES.shortTerm + longTermGainsUsd * TAX_RATES.longTerm;

  return {
    realizedGainsUsd,
    shortTermGainsUsd,
    longTermGainsUsd,
    estimatedTaxUsd,
  };
}

/**
 * Quarter bounds (1-based quarter: 1 = Jan–Mar, 2 = Apr–Jun, 3 = Jul–Sep, 4 = Oct–Dec).
 */
function getQuarterBounds(year: number, quarter: number): { start: number; end: number } {
  const startMonth = (quarter - 1) * 3;
  const endMonth = startMonth + 2;
  return {
    start: new Date(year, startMonth, 1).getTime(),
    end: new Date(year, endMonth, 31, 23, 59, 59, 999).getTime(),
  };
}

/**
 * Calculates tax summary for transactions that occurred in the given calendar quarter.
 * Use for scenario charts (tax by quarter). Quarter is 1–4.
 */
export function calculateTaxSummaryForQuarter(
  processedTransactions: ProcessedTransaction[],
  year: number,
  quarter: number
): TaxSummaryForYear {
  const { start, end } = getQuarterBounds(year, quarter);
  let shortTermGainsUsd = 0;
  let longTermGainsUsd = 0;

  for (const processed of processedTransactions) {
    const txTime = new Date(processed.transaction.timestamp).getTime();
    if (txTime < start || txTime > end) continue;

    for (const matchedLot of processed.matchedLots) {
      if (matchedLot.isShortTerm) {
        shortTermGainsUsd += matchedLot.gainUsd;
      } else {
        longTermGainsUsd += matchedLot.gainUsd;
      }
    }
  }

  const realizedGainsUsd = shortTermGainsUsd + longTermGainsUsd;
  const estimatedTaxUsd =
    shortTermGainsUsd * TAX_RATES.shortTerm + longTermGainsUsd * TAX_RATES.longTerm;

  return {
    realizedGainsUsd,
    shortTermGainsUsd,
    longTermGainsUsd,
    estimatedTaxUsd,
  };
}
