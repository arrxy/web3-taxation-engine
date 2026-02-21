export interface UnifiedTransaction {
  txHash: string;
  timestamp: number; // unix
  assetIn?: string;
  amountIn?: number;
  assetOut?: string;
  amountOut?: number;
  feeAsset?: string;
  feeAmount?: number;
  chain: 'ethereum' | 'solana';
  txType: 'buy' | 'sell' | 'swap' | 'transfer';
}