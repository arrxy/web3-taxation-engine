export interface UnifiedTransaction {
  txHash: string;
  timestamp: number; // unix
  assetIn?: string;
  amountIn?: number;
  assetOut?: string;
  amountOut?: number;
  feeAsset?: string;
  feeAmount?: number;
  chain?: string;
  assetInSymbol?: string;
  assetOutSymbol?: string;
  assetInTokenName?: string;
  assetOutTokenName?: string;

  assetInAddress?: string;
  assetOutAddress?: string;
  txType: 'buy' | 'sell' | 'swap' | 'transfer';
}

export type SupportedChain =
  | 'evm'
  | 'ethereum'
  | 'polygon'
  | 'arbitrum'
  | 'optimism'
  | 'base'
  | 'solana';
