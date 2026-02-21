import { UnifiedTransaction } from '../../common/interfaces/unified-transaction.interface';

export interface ChainAdapter {
  /**
   * Fetch raw blockchain transactions
   */
  fetchTransactions(address: string): Promise<any[]>;

  /**
   * Convert raw blockchain transactions into
   * normalized UnifiedTransaction objects
   */
  normalizeTransactions(rawTxs: any[], address: string): UnifiedTransaction[];

  /**
   * Convenience method:
   * Fetch + normalize in one call
   */
  fetchAndNormalize(address: string): Promise<UnifiedTransaction[]>;
}

