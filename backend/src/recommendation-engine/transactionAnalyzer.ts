export function analyzeTransactions(txs: any[]) {
  const sells = txs.filter(t => t.txType === "sell")
  const buys = txs.filter(t => t.txType === "buy")

  return {
    numTrades: txs.length,
    sellPressure: sells.length / Math.max(buys.length, 1),
    dexSwaps: txs.filter(t => t.txType === "swap").length
  }
}