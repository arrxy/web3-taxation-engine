import type { Lot } from "./types";
import { cloneLot } from "./lot";

/**
 * Portfolio maintains FIFO queues of lots for each asset
 * Each asset maps to an array of lots (oldest first)
 */
export class Portfolio {
  private lots: Record<string, Lot[]>;

  constructor(lots?: Record<string, Lot[]>) {
    this.lots = lots ? this.deepCloneLots(lots) : {};
  }

  /**
   * Adds a new lot to the portfolio for the given asset
   */
  addLot(lot: Lot): void {
    if (!this.lots[lot.asset]) {
      this.lots[lot.asset] = [];
    }
    this.lots[lot.asset].push(cloneLot(lot));
  }

  /**
   * Gets all lots for an asset (oldest first)
   */
  getLots(asset: string): Lot[] {
    return this.lots[asset] || [];
  }

  /**
   * Removes a lot from the portfolio by reference
   */
  removeLot(asset: string, lotIndex: number): void {
    if (!this.lots[asset] || lotIndex < 0 || lotIndex >= this.lots[asset].length) {
      throw new Error(`Invalid lot index ${lotIndex} for asset ${asset}`);
    }
    this.lots[asset].splice(lotIndex, 1);
    if (this.lots[asset].length === 0) {
      delete this.lots[asset];
    }
  }

  /**
   * Updates a lot at a specific index
   */
  updateLot(asset: string, lotIndex: number, updatedLot: Lot): void {
    if (!this.lots[asset] || lotIndex < 0 || lotIndex >= this.lots[asset].length) {
      throw new Error(`Invalid lot index ${lotIndex} for asset ${asset}`);
    }
    this.lots[asset][lotIndex] = cloneLot(updatedLot);
  }

  /**
   * Gets the total amount of an asset held in the portfolio
   */
  getTotalAmount(asset: string): number {
    return this.getLots(asset).reduce((sum, lot) => sum + lot.amount, 0);
  }

  /**
   * Gets all assets currently held in the portfolio
   */
  getAssets(): string[] {
    return Object.keys(this.lots);
  }

  /**
   * Gets remaining holdings as a record of asset -> total amount
   */
  getRemainingHoldings(): Record<string, number> {
    const holdings: Record<string, number> = {};
    for (const asset of this.getAssets()) {
      holdings[asset] = this.getTotalAmount(asset);
    }
    return holdings;
  }

  /**
   * Deep clones the portfolio for scenario simulation
   */
  clone(): Portfolio {
    return new Portfolio(this.lots);
  }

  /**
   * Deep clones the lots record
   */
  private deepCloneLots(lots: Record<string, Lot[]>): Record<string, Lot[]> {
    const cloned: Record<string, Lot[]> = {};
    for (const [asset, lotArray] of Object.entries(lots)) {
      cloned[asset] = lotArray.map(cloneLot);
    }
    return cloned;
  }

  /**
   * Gets internal lots structure (for testing/debugging)
   */
  getInternalLots(): Record<string, Lot[]> {
    return this.deepCloneLots(this.lots);
  }
}
