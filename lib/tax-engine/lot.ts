import type { Lot } from "./types";

/**
 * Creates a new lot from a buy transaction
 */
export function createLot(
  asset: string,
  amount: number,
  costBasisUsd: number,
  timestamp: string
): Lot {
  if (amount <= 0) {
    throw new Error(`Lot amount must be positive, got ${amount}`);
  }
  if (costBasisUsd < 0) {
    throw new Error(`Cost basis cannot be negative, got ${costBasisUsd}`);
  }

  return {
    asset,
    amount,
    costBasisUsd,
    timestamp,
  };
}

/**
 * Calculates the cost basis per unit for a lot
 */
export function getCostBasisPerUnit(lot: Lot): number {
  return lot.costBasisUsd / lot.amount;
}

/**
 * Creates a partial lot by reducing the amount of an existing lot
 */
export function reduceLot(lot: Lot, amountToReduce: number): Lot {
  if (amountToReduce <= 0) {
    throw new Error(`Amount to reduce must be positive, got ${amountToReduce}`);
  }
  if (amountToReduce > lot.amount) {
    throw new Error(
      `Cannot reduce lot by ${amountToReduce}, lot only has ${lot.amount}`
    );
  }

  const costBasisPerUnit = getCostBasisPerUnit(lot);
  const remainingAmount = lot.amount - amountToReduce;
  const remainingCostBasis = remainingAmount * costBasisPerUnit;

  return {
    ...lot,
    amount: remainingAmount,
    costBasisUsd: remainingCostBasis,
  };
}

/**
 * Deep clones a lot for scenario simulation
 */
export function cloneLot(lot: Lot): Lot {
  return {
    asset: lot.asset,
    amount: lot.amount,
    costBasisUsd: lot.costBasisUsd,
    timestamp: lot.timestamp,
  };
}
