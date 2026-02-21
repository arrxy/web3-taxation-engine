export interface PriceOracle {
  fetchPricesForTxs(transactions: any[]): Promise<void>;
  getPrice(chain: string | undefined, asset: string | undefined, timestamp: number): number;
  fetchCurrentPrices(keys: any): Promise<any>;
}