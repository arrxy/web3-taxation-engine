export function analyzeCompliance(transactions: any[]) {
  const txs = Array.isArray(transactions) ? transactions : [];
  let buyUSD = 0;
  let sellUSD = 0;
  let swapCount = 0;
  let sellCount = 0;
  let missingValueTrailCount = 0;
  let missingIdentityTrailCount = 0;
  let unknownTypeCount = 0;
  let futureDatedCount = 0;
  let largeMovementCount = 0;
  let transferCount = 0;
  const oneDayMs = 24 * 60 * 60 * 1000;
  const now = Date.now();

  const suspiciousTransactions: {
    txHash: string;
    txType: string;
    reason: string;
    riskLevel: "high" | "medium" | "low";
    amountUSD: number;
    timestamp: number;
  }[] = [];

  const registerSuspicious = (
    tx: any,
    reason: string,
    riskLevel: "high" | "medium" | "low",
    amountUSD: number
  ) => {
    suspiciousTransactions.push({
      txHash: tx?.txHash ?? "unknown",
      txType: tx?.txType ?? "unknown",
      reason,
      riskLevel,
      amountUSD: round(amountUSD),
      timestamp: Number(tx?.timestamp ?? 0),
    });
  };

  for (const tx of txs) {
    const txType = tx?.txType;
    const tsRaw = Number(tx?.timestamp ?? 0);
    const ts = tsRaw < 1e12 ? tsRaw * 1000 : tsRaw;
    const assetInUSD = Number(tx?.assetInUSD ?? 0);
    const assetOutUSD = Number(tx?.assetOutUSD ?? 0);
    const txUsdValue = Math.max(assetInUSD, assetOutUSD, 0);
    const hasHash = Boolean(String(tx?.txHash ?? "").trim());

    if (!hasHash) {
      missingIdentityTrailCount++;
      registerSuspicious(tx, "Missing transaction hash (incomplete audit trail).", "high", txUsdValue);
    }
    if (ts > now + oneDayMs) {
      futureDatedCount++;
      registerSuspicious(tx, "Future-dated transaction timestamp detected.", "medium", txUsdValue);
    }
    if (txUsdValue >= 10000) {
      largeMovementCount++;
      registerSuspicious(tx, "Large-value movement exceeds $10,000 review threshold.", "medium", txUsdValue);
    }

    if (txType === "transfer") transferCount++;
    if (tx.txType === "buy") {
      buyUSD += assetInUSD || 0;
      if (assetInUSD <= 0) {
        missingValueTrailCount++;
        registerSuspicious(tx, "Buy transaction missing USD value trail.", "high", txUsdValue);
      }
    }

    if (tx.txType === "sell") {
      sellUSD += assetOutUSD || 0;
      sellCount++;
      if (assetOutUSD <= 0) {
        missingValueTrailCount++;
        registerSuspicious(tx, "Sell transaction missing USD proceeds value.", "high", txUsdValue);
      }
    }

    if (tx.txType === "swap") {
      swapCount++;
      if (assetInUSD <= 0 || assetOutUSD <= 0) {
        missingValueTrailCount++;
        registerSuspicious(tx, "Swap transaction missing one or both USD legs.", "high", txUsdValue);
      }
    }

    if (txType !== "buy" && txType !== "sell" && txType !== "swap" && txType !== "transfer") {
      unknownTypeCount++;
      registerSuspicious(tx, "Unknown transaction type cannot be classified for IRS reporting.", "medium", txUsdValue);
    }
  }

  const totalTransactions = txs.length;
  const highFrequencyTrader = totalTransactions > 100;
  const hasTaxableEvents = sellCount > 0 || swapCount > 0;
  const suspiciousCount = suspiciousTransactions.length;
  const auditScore = Math.round(
    Math.max(
      0,
      Math.min(
        100,
        20 +
          (hasTaxableEvents ? 18 : 0) +
          (highFrequencyTrader ? 15 : 0) +
          Math.min(18, missingValueTrailCount * 4) +
          Math.min(14, missingIdentityTrailCount * 5) +
          Math.min(10, unknownTypeCount * 3) +
          Math.min(8, futureDatedCount * 3) +
          Math.min(10, largeMovementCount * 2)
      )
    )
  );
  const complianceScore = Math.max(0, 100 - auditScore);

  return {
    totalTransactions,
    totalBuyUSD: round(buyUSD),
    totalSellUSD: round(sellUSD),
    sellCount,
    swapCount,
    transferCount,
    highFrequencyTrader,
    hasTaxableEvents,
    suspiciousCount,
    missingValueTrailCount,
    missingIdentityTrailCount,
    unknownTypeCount,
    futureDatedCount,
    largeMovementCount,
    complianceScore,
    auditScore,
    usLawBasis: [
      "IRS Notice 2014-21 (virtual currency treated as property)",
      "IRS Rev. Rul. 2019-24 (specific digital asset events)",
      "Form 8949 and Schedule D reporting for disposals",
      "Recordkeeping expectations under IRS general substantiation rules",
    ],
    suspiciousTransactions: suspiciousTransactions.slice(0, 25),
  };
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}
