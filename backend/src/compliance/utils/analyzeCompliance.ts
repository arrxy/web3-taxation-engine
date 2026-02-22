export function analyzeCompliance(transactions: any[]) {
  let buyUSD = 0;
  let sellUSD = 0;
  let swapCount = 0;
  let sellCount = 0;

  for (const tx of transactions) {
    if (tx.txType === "buy") {
      buyUSD += tx.assetInUSD || 0;
    }

    if (tx.txType === "sell") {
      sellUSD += tx.assetOutUSD || 0;
      sellCount++;
    }

    if (tx.txType === "swap") {
      swapCount++;
    }
  }

  return {
    totalTransactions: transactions.length,
    totalBuyUSD: round(buyUSD),
    totalSellUSD: round(sellUSD),
    sellCount,
    swapCount,
    highFrequencyTrader: transactions.length > 100,
    hasTaxableEvents: sellCount > 0 || swapCount > 0
  };
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}