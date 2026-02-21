export type CryptoAsset = {
  symbol: string;      // BTC, ETH, SOL
  amount: number;      // wallet balance
  avgBuyPrice?: number; // optional (often unknown)
};

export type WalletInput = {
  walletAddress?: string; // future use
  riskProfile: "low" | "medium" | "high";
  horizon: "short" | "long";
  assets: CryptoAsset[];
};