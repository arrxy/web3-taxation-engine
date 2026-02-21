import type { Lot, MatchedLot } from "./types";
import { getCostBasisPerUnit, reduceLot } from "./lot";
import { LONG_TERM_THRESHOLD_DAYS } from "./types";

/**
 * Calculates holding period in days between two timestamps
 */
function calculateHoldingPeriodDays(
  lotTimestamp: string,
  sellTimestamp: string
): number {
  const lotDate = new Date(lotTimestamp);
  const sellDate = new Date(sellTimestamp);
  const diffMs = sellDate.getTime() - lotDate.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return diffDays;
}

/**
 * Matches a sell amount against lots using FIFO (First-In, First-Out)
 * Returns matched lots and updates the portfolio in place
 */
export function matchSellFIFO(
  portfolio: { getLots(asset: string): Lot[]; removeLot(asset: string, index: number): void; updateLot(asset: string, index: number, lot: Lot): void },
  asset: string,
  sellAmount: number,
  sellPricePerUnit: number,
  sellTimestamp: string
): MatchedLot[] {
  if (sellAmount <= 0) {
    throw new Error(`Sell amount must be positive, got ${sellAmount}`);
  }
  if (sellPricePerUnit < 0) {
    throw new Error(`Sell price cannot be negative, got ${sellPricePerUnit}`);
  }

  const matchedLots: MatchedLot[] = [];
  let remainingToMatch = sellAmount;
  const lots = portfolio.getLots(asset);
  let lotIndex = 0;

  // Process lots in FIFO order (oldest first)
  while (remainingToMatch > 0 && lotIndex < lots.length) {
    const lot = lots[lotIndex];
    const amountToMatch = Math.min(remainingToMatch, lot.amount);
    const costBasisPerUnit = getCostBasisPerUnit(lot);
    const gainPerUnit = sellPricePerUnit - costBasisPerUnit;
    const gainUsd = gainPerUnit * amountToMatch;
    const holdingPeriodDays = calculateHoldingPeriodDays(
      lot.timestamp,
      sellTimestamp
    );
    const isShortTerm = holdingPeriodDays < LONG_TERM_THRESHOLD_DAYS;

    // Record the match
    matchedLots.push({
      lot: { ...lot },
      amountMatched: amountToMatch,
      gainUsd,
      holdingPeriodDays,
      isShortTerm,
    });

    // Update the lot or remove it
    if (amountToMatch === lot.amount) {
      // Fully consumed - remove the lot
      portfolio.removeLot(asset, lotIndex);
      // Don't increment lotIndex since we removed this one
    } else {
      // Partially consumed - reduce the lot
      const updatedLot = reduceLot(lot, amountToMatch);
      portfolio.updateLot(asset, lotIndex, updatedLot);
      lotIndex++;
    }

    remainingToMatch -= amountToMatch;
  }

  if (remainingToMatch > 0) {
    throw new Error(
      `Insufficient holdings: tried to sell ${sellAmount} ${asset}, but only ${sellAmount - remainingToMatch} available`
    );
  }

  return matchedLots;
}
