import { delay, maybeFail } from "@/lib/mockApi";
import { getAssetName } from "@/lib/tokenNames";
import {
  processTransactionsAndGetProcessed,
  calculateTaxSummaryForYear,
  TAX_RATES,
  type UnifiedTransaction,
} from "tax-engine";
import type {
  Transaction,
  PortfolioSnapshot,
  TaxReport,
  ScenarioInput,
  ScenarioResult,
  ComplianceReport,
  RiskFlag,
  AiInsight,
  Holding,
  ValidationIssue,
  IngestResponse,
  IngestToken,
  IngestTransaction,
} from "@/types";

export interface UploadResponse {
  previewRows: Transaction[];
  coveragePricedPercent?: number;
  issues?: ValidationIssue[];
}

// --- Mock data generators ---
const MOCK_HOLDINGS: Holding[] = [
  { asset: "BTC", amount: 0.15, costBasisUsd: 42000, costBasisPerUnit: 280000, currentPriceUsd: 43200, unrealizedGainUsd: 2280, unrealizedGainPercent: 5.43, acquisitionDate: "2024-01-10", lotIds: ["lot-btc-1"] },
  { asset: "ETH", amount: 2.5, costBasisUsd: 5200, costBasisPerUnit: 2080, currentPriceUsd: 2280, unrealizedGainUsd: 500, unrealizedGainPercent: 9.62, acquisitionDate: "2024-02-01", lotIds: ["lot-eth-1"] },
  { asset: "SOL", amount: 120, costBasisUsd: 6100, costBasisPerUnit: 50.83, currentPriceUsd: 142, unrealizedGainUsd: 10940, unrealizedGainPercent: 179.3, acquisitionDate: "2023-11-15", lotIds: ["lot-sol-1", "lot-sol-2"] },
  { asset: "USDC", amount: 5000, costBasisUsd: 5000, costBasisPerUnit: 1, currentPriceUsd: 1, unrealizedGainUsd: 0, unrealizedGainPercent: 0, lotIds: ["lot-usdc-1"] },
];

const MOCK_TXS: Transaction[] = [
  { id: "tx-1", timestamp: "2024-01-10T14:00:00Z", assetIn: "USD", assetOut: "BTC", amountIn: 4200, amountOut: 0.05, priceUsd: 42000, source: "binance", txType: "buy", classificationConfidence: 0.98 },
  { id: "tx-2", timestamp: "2024-02-01T09:30:00Z", assetIn: "USD", assetOut: "ETH", amountIn: 2600, amountOut: 1.25, priceUsd: 2080, source: "binance", txType: "buy", classificationConfidence: 0.99 },
  { id: "tx-3", timestamp: "2023-11-15T16:00:00Z", assetIn: "USDC", assetOut: "SOL", amountIn: 3050, amountOut: 60, priceUsd: 50.83, source: "jupiter", txType: "swap", classificationConfidence: 0.95 },
  { id: "tx-4", timestamp: "2024-03-10T11:00:00Z", assetIn: "SOL", assetOut: "USDC", amountIn: 10, amountOut: 1420, priceUsd: 142, source: "phantom", txType: "sell", classificationConfidence: 0.97 },
  { id: "tx-5", timestamp: "2024-03-12T08:00:00Z", assetIn: "SOL", assetOut: "THAD", amountIn: 5, amountOut: 1000, priceUsd: undefined, source: "jupiter", txType: "swap", classificationConfidence: 0.6 },
  ...Array.from({ length: 20 }, (_, i) => ({
    id: `tx-${i + 6}`,
    timestamp: new Date(Date.now() - (i + 1) * 86400000 * 7).toISOString(),
    assetIn: i % 2 ? "USDC" : "SOL",
    assetOut: i % 2 ? "SOL" : "USDC",
    amountIn: 100 + i * 10,
    amountOut: 1 + i * 0.5,
    priceUsd: 140 + Math.random() * 10,
    source: ["binance", "phantom", "jupiter"][i % 3] as "binance" | "phantom" | "jupiter",
    txType: ["buy", "sell", "swap"][i % 3] as "buy" | "sell" | "swap",
    classificationConfidence: 0.85 + Math.random() * 0.1,
  })),
];

function mockPortfolioSnapshot(): PortfolioSnapshot {
  const unrealized = MOCK_HOLDINGS.reduce((s, h) => s + h.unrealizedGainUsd, 0);
  const totalValue = MOCK_HOLDINGS.reduce((s, h) => s + (h.amount * (h.currentPriceUsd ?? h.costBasisPerUnit)), 0);
  return {
    asOf: new Date().toISOString(),
    totalValueUsd: totalValue,
    holdings: MOCK_HOLDINGS,
    unrealizedGainsUsd: unrealized,
    realizedGainsYtdUsd: 18200,
    estimatedTaxIfSellNowUsd: 125990,
    dataCoveragePercent: 92,
    pricedCount: 23,
    missingPriceCount: 2,
  };
}

function mockTaxReport(): TaxReport {
  return {
    asOf: new Date().toISOString(),
    shortTermGainsUsd: 8200,
    longTermGainsUsd: 10000,
    totalRealizedGainsUsd: 18200,
    estimatedTaxOwedUsd: 14200,
    effectiveRatePercent: 22,
    byAsset: [
      { asset: "SOL", shortTerm: 5200, longTerm: 3000 },
      { asset: "ETH", shortTerm: 2000, longTerm: 0 },
      { asset: "BTC", shortTerm: 1000, longTerm: 7000 },
    ],
  };
}

function mockScenarioResult(input: ScenarioInput): ScenarioResult {
  const quarters = Array.from({ length: input.horizonQuarters }, (_, i) => ({
    quarter: i + 1,
    year: 2024,
    salesUsd: 78000 + i * 5000,
    taxUsd: 18000 + i * 2000,
    proceedsUsd: 60000 + i * 3000,
    holdingsRemainingUsd: 220000 - (i + 1) * 55000,
  }));
  return {
    id: `sc-${Date.now()}`,
    input,
    netProceedsUsd: 245000,
    totalTaxUsd: 72000,
    realizedGainsUsd: 95000,
    effectiveRatePercent: 22.5,
    riskScore: 35,
    byQuarter: quarters,
    holdingsRemaining: MOCK_HOLDINGS.map((h) => ({ ...h, amount: h.amount * 0.5 })),
    runAt: new Date().toISOString(),
  };
}

function mockComplianceReport(): ComplianceReport {
  const flags: RiskFlag[] = [
    { id: "rf-1", category: "missing_price", severity: "high", title: "Missing price for THAD swap", description: "3 tx(s) have no USD price; tax estimate may be understated.", impactedEstimateMinUsd: 50, impactedEstimateMaxUsd: 200, txIds: ["tx-5"] },
    { id: "rf-2", category: "unclassified_tx", severity: "medium", title: "Unclassified DeFi swap", description: "1 swap could not be auto-classified.", txIds: ["tx-5"] },
    { id: "rf-3", category: "transfer_ambiguity", severity: "low", title: "Transfer between own wallets", description: "2 transfers may be same owner; no tax impact if so.", txIds: [] },
  ];
  return {
    asOf: new Date().toISOString(),
    auditRiskScore: 42,
    flags,
    missingPriceCount: 3,
    unclassifiedTxCount: 1,
    transferAmbiguityCount: 2,
  };
}

// --- API functions ---

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

/** Ingest wallet: POST to /api/ingest (Next proxy), which forwards to backend /ingest. */
export async function ingestWallet(address: string): Promise<IngestResponse> {
  const res = await fetch("/api/ingest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ address: address.trim() }),
  });
  const raw = await res.text();
  if (!res.ok) {
    let message = raw;
    try {
      const j = JSON.parse(raw);
      message = j.detail || j.error || j.message || message;
    } catch {
      if (raw.startsWith("<!") || raw.startsWith("<html")) {
        message = "Backend not reachable. Run the backend (e.g. in backend/: npm run start) and run frontend on a different port (e.g. npm run dev:port3001).";
      }
    }
    throw new Error(message || `Ingest failed: ${res.status}`);
  }
  return raw ? JSON.parse(raw) : {};
}

/**
 * Compute weighted-average cost per unit for each token from transactions (chronological).
 * Uses chain+address keys so positions match across full history (all years), same as realized-gains replay.
 */
function computeWeightedAverageCostBasis(
  tokens: IngestToken[],
  transactions: IngestTransaction[]
): Record<string, number> {
  const sortedTxns = [...(transactions ?? [])].sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));
  const chainDefault = sortedTxns[0]?.chain ?? "";
  const posKey = (c: string | undefined, a: string | undefined) =>
    (a ?? "").toLowerCase() ? `${(c ?? "").toLowerCase()}-${(a ?? "").toLowerCase()}` : "";

  const currentBalanceByAddress: Record<string, number> = {};
  for (const t of tokens) {
    const k = posKey(t.chainId ?? chainDefault, t.tokenAddress);
    currentBalanceByAddress[k] = t.balance;
  }

  const totalCostByAddress: Record<string, number> = {};
  const totalAmountByAddress: Record<string, number> = {};
  for (const t of tokens) {
    const k = posKey(t.chainId ?? chainDefault, t.tokenAddress);
    totalCostByAddress[k] = 0;
    totalAmountByAddress[k] = 0;
  }

  for (const tx of sortedTxns) {
    const chain = tx.chain ?? chainDefault;
    if (tx.txType === "buy" && tx.assetInAddress != null) {
      const addr = posKey(chain, tx.assetInAddress);
      const amountIn = Number(tx.amountIn ?? 0);
      const costIn = Number(tx.assetInUSD ?? 0);
      if (amountIn > 0 && addr) {
        totalCostByAddress[addr] = (totalCostByAddress[addr] ?? 0) + costIn;
        totalAmountByAddress[addr] = (totalAmountByAddress[addr] ?? 0) + amountIn;
      }
    }
    if (tx.assetOutAddress != null && tx.txType !== "sell") {
      const addr = posKey(chain, tx.assetOutAddress);
      const amountOut = Number(tx.amountOut ?? 0);
      const costIn = Number(tx.assetInUSD ?? 0);
      if (amountOut > 0 && addr) {
        totalCostByAddress[addr] = (totalCostByAddress[addr] ?? 0) + costIn;
        totalAmountByAddress[addr] = (totalAmountByAddress[addr] ?? 0) + amountOut;
      }
    }
    if (tx.txType === "sell" && tx.assetOutAddress != null) {
      const addr = posKey(chain, tx.assetOutAddress);
      const amountOut = Number(tx.amountOut ?? 0);
      const totalCost = totalCostByAddress[addr] ?? 0;
      const totalAmount = totalAmountByAddress[addr] ?? 0;
      if (amountOut > 0 && totalAmount > 0 && addr) {
        const costPerUnit = totalCost / totalAmount;
        const costRemoved = costPerUnit * amountOut;
        totalCostByAddress[addr] = Math.max(0, totalCost - costRemoved);
        totalAmountByAddress[addr] = Math.max(0, totalAmount - amountOut);
      }
    }
    if (tx.assetInAddress != null && tx.txType !== "buy") {
      const addr = posKey(chain, tx.assetInAddress);
      const amountIn = Number(tx.amountIn ?? 0);
      const totalCost = totalCostByAddress[addr] ?? 0;
      const totalAmount = totalAmountByAddress[addr] ?? 0;
      if (amountIn > 0 && totalAmount > 0 && addr) {
        const costPerUnit = totalCost / totalAmount;
        const costRemoved = costPerUnit * amountIn;
        totalCostByAddress[addr] = Math.max(0, totalCost - costRemoved);
        totalAmountByAddress[addr] = Math.max(0, totalAmount - amountIn);
      }
    }
  }

  const costBasisByAddress: Record<string, number> = {};
  for (const t of tokens) {
    const addr = t.tokenAddress;
    const k = posKey(t.chainId ?? chainDefault, t.tokenAddress);
    const totalCost = totalCostByAddress[k] ?? 0;
    const totalAmount = totalAmountByAddress[k] ?? 0;
    const weightedAvgCostPerUnit = totalAmount > 0 ? totalCost / totalAmount : 0;
    const currentBalance = currentBalanceByAddress[k] ?? t.balance;
    costBasisByAddress[addr] = weightedAvgCostPerUnit * currentBalance;
  }
  return costBasisByAddress;
}

/** Current calendar year bounds (ms). */
function getCurrentYearBounds(): { start: number; end: number } {
  const y = new Date().getFullYear();
  return {
    start: new Date(y, 0, 1).getTime(),
    end: new Date(y, 11, 31, 23, 59, 59, 999).getTime(),
  };
}

/** Normalize ingest tx timestamp to ms (backend may send seconds or ms). */
function txTimeMs(tx: IngestTransaction): number {
  const t = Number(tx.timestamp);
  return t < 1e12 ? t * 1000 : t;
}

function addrKey(addr: string | undefined): string {
  return (addr ?? "").toLowerCase();
}

/** Per-chain position key so buys/sells match on the same chain; full history (all years) is replayed. */
function positionKey(chain: string | undefined, addr: string | undefined): string {
  const c = (chain ?? "").toLowerCase();
  const a = addrKey(addr);
  return a ? `${c}-${a}` : a;
}

/** Compute realized gains YTD: replay FULL history (all years), count gain only when disposal is in current year. */
function computeRealizedGainsYtd(tokens: IngestToken[], transactions: IngestTransaction[]): number {
  const { start, end } = getCurrentYearBounds();
  const sortedTxns = [...(transactions ?? [])].sort((a, b) => txTimeMs(a) - txTimeMs(b));
  const chainDefault = sortedTxns[0]?.chain ?? "";
  const totalCostByAddress: Record<string, number> = {};
  const totalAmountByAddress: Record<string, number> = {};
  for (const t of tokens) {
    const k = positionKey(t.chainId ?? chainDefault, t.tokenAddress);
    totalCostByAddress[k] = 0;
    totalAmountByAddress[k] = 0;
  }
  for (const tx of sortedTxns) {
    const chain = tx.chain ?? chainDefault;
    if (tx.assetInAddress != null) {
      const k = positionKey(chain, tx.assetInAddress);
      totalCostByAddress[k] ??= 0;
      totalAmountByAddress[k] ??= 0;
    }
    if (tx.assetOutAddress != null) {
      const k = positionKey(chain, tx.assetOutAddress);
      totalCostByAddress[k] ??= 0;
      totalAmountByAddress[k] ??= 0;
    }
  }
  let realizedGainsYtdUsd = 0;
  for (const tx of sortedTxns) {
    const ts = txTimeMs(tx);
    const inCurrentYear = ts >= start && ts <= end;
    const amountIn = Number(tx.amountIn ?? 0);
    const amountOut = Number(tx.amountOut ?? 0);
    const chain = tx.chain ?? chainDefault;

    // Backend "sell" = outgoing only: we dispose of assetOut. Count realized gain and reduce that position.
    if (tx.txType === "sell" && tx.assetOutAddress != null && amountOut > 0) {
      const addr = positionKey(chain, tx.assetOutAddress);
      const totalCost = totalCostByAddress[addr] ?? 0;
      const totalAmount = totalAmountByAddress[addr] ?? 0;
      if (totalAmount > 0) {
        const costPerUnit = totalCost / totalAmount;
        const costRemoved = costPerUnit * amountOut;
        if (inCurrentYear) {
          const proceeds = Number(tx.assetOutUSD ?? 0);
          realizedGainsYtdUsd += proceeds - costRemoved;
        }
        totalCostByAddress[addr] = Math.max(0, totalCost - costRemoved);
        totalAmountByAddress[addr] = Math.max(0, totalAmount - amountOut);
      }
    }

    // Disposal of assetIn (swap or Solana-style sell): count realized gain.
    if (tx.assetInAddress != null && amountIn > 0 && inCurrentYear) {
      const addr = positionKey(chain, tx.assetInAddress);
      const totalCost = totalCostByAddress[addr] ?? 0;
      const totalAmount = totalAmountByAddress[addr] ?? 0;
      if (totalAmount > 0) {
        const costPerUnit = totalCost / totalAmount;
        const costRemoved = costPerUnit * amountIn;
        const proceeds = Number(tx.assetOutUSD ?? 0);
        realizedGainsYtdUsd += proceeds - costRemoved;
      }
    }

    // Add to position: buy (incoming only) or incoming leg of swap (any year)
    if (tx.txType === "buy" && tx.assetInAddress != null && amountIn > 0) {
      const addr = positionKey(chain, tx.assetInAddress);
      const costIn = Number(tx.assetInUSD ?? 0);
      totalCostByAddress[addr] = (totalCostByAddress[addr] ?? 0) + costIn;
      totalAmountByAddress[addr] = (totalAmountByAddress[addr] ?? 0) + amountIn;
    }
    if (tx.assetOutAddress != null && amountOut > 0 && tx.txType !== "sell") {
      const addr = positionKey(chain, tx.assetOutAddress);
      const costIn = Number(tx.assetInUSD ?? 0);
      totalCostByAddress[addr] = (totalCostByAddress[addr] ?? 0) + costIn;
      totalAmountByAddress[addr] = (totalAmountByAddress[addr] ?? 0) + amountOut;
    }

    // Remove from position (disposal of assetIn) — only for swap, not for buy (buy = we received assetIn)
    if (tx.assetInAddress != null && amountIn > 0 && tx.txType !== "buy") {
      const addr = positionKey(chain, tx.assetInAddress);
      const totalCost = totalCostByAddress[addr] ?? 0;
      const totalAmount = totalAmountByAddress[addr] ?? 0;
      if (totalAmount > 0) {
        const costPerUnit = totalCost / totalAmount;
        const costRemoved = costPerUnit * amountIn;
        totalCostByAddress[addr] = Math.max(0, totalCost - costRemoved);
        totalAmountByAddress[addr] = Math.max(0, totalAmount - amountIn);
      }
    }
  }
  return Math.round(realizedGainsYtdUsd * 100) / 100;
}

/**
 * Map ingest transactions to tax-engine UnifiedTransaction (buy/sell/swap only).
 * Handles both conventions: Solana uses assetIn/amountIn for disposal and assetOut/amountOut for receipt;
 * EVM adapter uses for "buy" only assetIn/amountIn (incoming), for "sell" only assetOut/amountOut (outgoing).
 *
 * Tax-engine contract: Buy = assetOut/amountOut + priceUsd (per unit of assetOut); Sell = assetIn/amountIn + priceUsd (per unit of assetIn);
 * Swap = both sides, priceUsd = per unit of assetIn (sold). Timestamp must be ISO 8601 string. This mapping satisfies that contract.
 */
function mapIngestToUnifiedTransactions(txns: IngestTransaction[], chain: string): UnifiedTransaction[] {
  const source = chain === "solana" ? "phantom" : "jupiter";
  const toMs = (t: number) => (t < 1e12 ? t * 1000 : t);
  const out: UnifiedTransaction[] = [];
  for (let i = 0; i < txns.length; i++) {
    const tx = txns[i];
    const txType = tx.txType;
    if (txType !== "buy" && txType !== "sell" && txType !== "swap") continue;
    const amountIn = Number(tx.amountIn ?? 0);
    const amountOut = Number(tx.amountOut ?? 0);
    const assetInUSD = Number(tx.assetInUSD ?? 0);
    const assetOutUSD = Number(tx.assetOutUSD ?? 0);
    const assetInDisplay = tx.assetInSymbol ?? tx.assetIn ?? "Unknown";
    const assetOutDisplay = tx.assetOutSymbol ?? tx.assetOut ?? "Unknown";

    // Backend EVM: buy = incoming only (assetIn/amountIn); sell = outgoing only (assetOut/amountOut). Solana: swap-style (both sides).
    let disposeAmount: number;
    let disposeAsset: string;
    let receiveAmount: number;
    let receiveAsset: string;
    let priceUsd: number;
    if (txType === "buy") {
      receiveAmount = amountIn;
      receiveAsset = assetInDisplay;
      if (receiveAmount <= 0) continue;
      priceUsd = assetInUSD > 0 ? assetInUSD / receiveAmount : 0;
      out.push({
        id: tx.txHash ?? `tx-${i}`,
        timestamp: tx.timestamp != null ? new Date(toMs(tx.timestamp)).toISOString() : new Date().toISOString(),
        source: source as "binance" | "phantom" | "jupiter",
        txType: "buy",
        assetOut: receiveAsset,
        amountOut: receiveAmount,
        priceUsd,
        feeUsd: 0,
      });
      continue;
    }
    if (txType === "sell") {
      disposeAmount = amountOut;
      disposeAsset = assetOutDisplay;
      if (disposeAmount <= 0) continue;
      priceUsd = assetOutUSD > 0 ? assetOutUSD / disposeAmount : 0;
      out.push({
        id: tx.txHash ?? `tx-${i}`,
        timestamp: tx.timestamp != null ? new Date(toMs(tx.timestamp)).toISOString() : new Date().toISOString(),
        source: source as "binance" | "phantom" | "jupiter",
        txType: "sell",
        assetIn: disposeAsset,
        amountIn: disposeAmount,
        priceUsd,
        feeUsd: 0,
      });
      continue;
    }
    // swap: both sides present
    if (amountIn <= 0) continue;
    disposeAmount = amountIn;
    disposeAsset = assetInDisplay;
    receiveAmount = amountOut;
    receiveAsset = assetOutDisplay;
    priceUsd = assetInUSD > 0 ? assetInUSD / disposeAmount : 0;
    out.push({
      id: tx.txHash ?? `tx-${i}`,
      timestamp: tx.timestamp != null ? new Date(toMs(tx.timestamp)).toISOString() : new Date().toISOString(),
      source: source as "binance" | "phantom" | "jupiter",
      txType: "swap",
      assetIn: disposeAsset,
      assetOut: receiveAsset,
      amountIn: disposeAmount,
      amountOut: receiveAmount,
      priceUsd,
      feeUsd: 0,
    });
  }
  return out;
}

/** Map ingest response to PortfolioSnapshot (holdings from tokens; cost basis from tx history; value from holdings). */
export function ingestToPortfolioSnapshot(data: IngestResponse): PortfolioSnapshot {
  const { accountDetails } = data;
  const tokens = accountDetails.tokens ?? [];
  const costByAddress = computeWeightedAverageCostBasis(tokens, data.transactions);

  const holdings: Holding[] = tokens
    .map((t: IngestToken) => {
      const valueUsd = t.valueCurrentUSD ?? t.balance * (t.priceCurrentUSD ?? 0);
      const price = t.priceCurrentUSD ?? 0;
      const chainId = t.chainId ?? "solana";
      const costBasisUsd = Math.max(0, costByAddress[t.tokenAddress] ?? 0) || valueUsd;
      const unrealizedGainUsd = valueUsd - costBasisUsd;
      const unrealizedGainPercent = costBasisUsd > 0 ? (unrealizedGainUsd / costBasisUsd) * 100 : 0;
      return {
        id: t.tokenAddress,
        asset: (t.symbol?.trim() || t.name?.trim()) || getAssetName(chainId, t.tokenAddress),
        amount: t.balance,
        costBasisUsd,
        costBasisPerUnit: costBasisUsd > 0 && t.balance > 0 ? costBasisUsd / t.balance : price || 1,
        currentPriceUsd: price,
        unrealizedGainUsd,
        unrealizedGainPercent,
        lotIds: [],
      };
    })
    .filter((h) => Math.round(h.amount * (h.currentPriceUsd ?? 0) * 100) / 100 > 0);

  const totalValueUsd = Math.round(holdings.reduce((s, h) => s + h.amount * (h.currentPriceUsd ?? 0), 0) * 100) / 100;
  const unrealizedGainsUsd = holdings.reduce((s, h) => s + h.unrealizedGainUsd, 0);
  const realizedGainsYtdUsd = computeRealizedGainsYtd(tokens, data.transactions ?? []);
  const pricedCount = tokens.filter((t: IngestToken) => (t.priceCurrentUSD ?? 0) > 0).length;
  const missingPriceCount = tokens.length - pricedCount;
  const dataCoveragePercent = tokens.length ? Math.round((pricedCount / tokens.length) * 100) : 100;

  let estimatedTaxYtdUsd = 0;
  try {
    const ingestTxns = data.transactions ?? [];
    const chain = ingestTxns[0]?.chain ?? "solana";
    const unified = mapIngestToUnifiedTransactions(ingestTxns, chain);
    if (unified.length > 0) {
      const processed = processTransactionsAndGetProcessed(unified);
      const yearSummary = calculateTaxSummaryForYear(processed, new Date().getFullYear());
      estimatedTaxYtdUsd = Math.round(yearSummary.estimatedTaxUsd * 100) / 100;
    }
  } catch {
    estimatedTaxYtdUsd = 0;
  }
  // When tax engine returns 0 but we have realized gains (e.g. asset name mismatch in FIFO), use a conservative estimate
  if (estimatedTaxYtdUsd === 0 && realizedGainsYtdUsd > 0) {
    estimatedTaxYtdUsd = Math.round(realizedGainsYtdUsd * TAX_RATES.shortTerm * 100) / 100;
  }

  return {
    asOf: new Date().toISOString(),
    totalValueUsd,
    holdings,
    unrealizedGainsUsd,
    realizedGainsYtdUsd,
    estimatedTaxIfSellNowUsd: estimatedTaxYtdUsd,
    dataCoveragePercent,
    pricedCount,
    missingPriceCount,
  };
}

/** Map ingest transactions to frontend Transaction[]. */
export function ingestToTransactions(data: IngestResponse): Transaction[] {
  const source = data.transactions?.[0]?.chain === "solana" ? "phantom" : "manual";
  const chain = data.transactions?.[0]?.chain ?? "solana";
  return (data.transactions ?? []).map((tx: IngestTransaction, i: number) => {
    const ts = tx.timestamp != null ? new Date(tx.timestamp).toISOString() : new Date().toISOString();
    const amountOut = Number(tx.amountOut ?? 0);
    const amountIn = Number(tx.amountIn ?? 0);
    const assetInUSD = Number(tx.assetInUSD ?? 0);
    const assetOutUSD = Number(tx.assetOutUSD ?? 0);
    const priceUsd =
      amountIn > 0 && tx.assetInUSD != null
        ? assetInUSD / amountIn
        : amountOut > 0 && tx.assetOutUSD != null
          ? assetOutUSD / amountOut
          : undefined;
    const priceBoughtPerUnit = amountOut > 0 && assetInUSD > 0 ? assetInUSD / amountOut : undefined;
    const txChain = tx.chain ?? chain;
    const assetInDisplay = tx.assetInSymbol ?? tx.assetIn ?? getAssetName(txChain, tx.assetInAddress ?? "");
    const assetOutDisplay = tx.assetOutSymbol ?? tx.assetOut ?? getAssetName(txChain, tx.assetOutAddress ?? "");
    return {
      id: tx.txHash ?? `tx-${i}`,
      timestamp: ts,
      assetIn: assetInDisplay,
      assetOut: assetOutDisplay,
      amountIn,
      amountOut,
      priceUsd,
      priceBoughtPerUnit,
      amountInvestedUsd: assetInUSD > 0 ? assetInUSD : undefined,
      amountReceivedUsd: assetOutUSD > 0 ? assetOutUSD : undefined,
      source,
      txType: tx.txType ?? "swap",
      txHash: tx.txHash,
    };
  });
}

/**
 * Upload CSV file(s) to backend. Backend processes CSV and returns normalized JSON (transactions).
 * Expect backend response: { previewRows: Transaction[], coveragePricedPercent?: number, issues?: ValidationIssue[] }.
 */
export async function ingestUpload(files: File[]): Promise<UploadResponse> {
  if (API_BASE) {
    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));
    const res = await fetch(`${API_BASE}/api/upload`, { method: "POST", body: formData });
    if (!res.ok) throw new Error("Upload failed");
    return res.json();
  }
  await delay();
  maybeFail(false, "Upload failed");
  const previewRows = MOCK_TXS.slice(0, 25);
  return { previewRows, coveragePricedPercent: 92, issues: [] };
}

export async function getPortfolioSnapshot(): Promise<PortfolioSnapshot> {
  await delay();
  maybeFail(false, "Portfolio fetch failed");
  return mockPortfolioSnapshot();
}

export async function getTransactions(filters?: { source?: string; txType?: string }): Promise<Transaction[]> {
  await delay();
  maybeFail(false, "Transactions fetch failed");
  let out = [...MOCK_TXS];
  if (filters?.source) out = out.filter((t) => t.source === filters.source);
  if (filters?.txType) out = out.filter((t) => t.txType === filters.txType);
  return out;
}

export async function getTaxReport(): Promise<TaxReport> {
  await delay();
  maybeFail(false, "Tax report failed");
  return mockTaxReport();
}

export async function runScenarioSimulation(input: ScenarioInput): Promise<ScenarioResult> {
  await delay();
  maybeFail(false, "Simulation failed");
  return mockScenarioResult(input);
}

export async function getTrueMarketsPrices(
  range: { from: string; to: string },
  assets: string[]
): Promise<{ asset: string; date: string; priceUsd: number }[]> {
  await delay();
  maybeFail(true, "TrueMarkets price service unavailable");
  const out: { asset: string; date: string; priceUsd: number }[] = [];
  const days = 30;
  for (const asset of assets) {
    const base = asset === "BTC" ? 43000 : asset === "ETH" ? 2250 : 140;
    for (let d = 0; d < days; d++) {
      out.push({
        asset,
        date: new Date(Date.now() - d * 86400000).toISOString().slice(0, 10),
        priceUsd: base + (Math.random() - 0.5) * base * 0.05,
      });
    }
  }
  return out;
}

export async function getNemotronInsights(
  _portfolio: PortfolioSnapshot,
  _scenario: ScenarioResult | null,
  _prices: { asset: string; date: string; priceUsd: number }[]
): Promise<AiInsight> {
  await delay();
  try {
    maybeFail(true, "Nemotron inference unavailable");
    return {
      sponsor: "nemotron",
      timestamp: new Date().toISOString(),
      coveragePercent: 92,
      inputsUsed: ["portfolio snapshot", "scenario result", "price history"],
      summaryBullets: [
        "Tax risk summary: 18% short-term exposure; consider holding SOL 32+ days for long-term rate.",
        "Exposure analysis: BTC/ETH/SOL mix is volatile; USDC provides stability.",
        "Behavioral insights: High DEX swap count (92) may trigger audit scrutiny.",
      ],
      details: "Portfolio intelligence generated from transaction history and scenario output.",
    };
  } catch {
    return {
      sponsor: "nemotron",
      timestamp: new Date().toISOString(),
      inputsUsed: ["portfolio snapshot"],
      summaryBullets: [
        "Fallback: Top gainers SOL (+179%), ETH (+9.6%), BTC (+5.4%).",
        "Short-term exposure: SOL 60 units, ETH 1.25 units.",
      ],
      error: "Nemotron inference unavailable",
    };
  }
}

export async function getClaudeStrategy(_scenario: ScenarioResult, _taxReport: TaxReport): Promise<AiInsight> {
  await delay();
  try {
    maybeFail(true, "Claude strategy service unavailable");
    return {
      sponsor: "claude",
      timestamp: new Date().toISOString(),
      coveragePercent: 100,
      inputsUsed: ["scenario result", "tax report"],
      summaryBullets: [
        "Holding SOL 32 more days converts gains to long-term, reducing estimated tax by 18%.",
        "Selling 25% per quarter smooths tax burden and may keep you in a lower bracket.",
        "Consider tax-loss harvesting on ETH lot acquired Feb 2024 if you have offsetting gains.",
      ],
      details: "Strategy explanation based on current tax rules and your scenario.",
    };
  } catch {
    return {
      sponsor: "claude",
      timestamp: new Date().toISOString(),
      inputsUsed: ["scenario result"],
      summaryBullets: [
        "Rule-based fallback: Prefer long-term holding (>12 months) for lower rates.",
        "Spread sales across quarters to manage bracket.",
      ],
      error: "Claude strategy service unavailable",
    };
  }
}

export async function getAugustCompliance(_portfolio: PortfolioSnapshot, _transactions: Transaction[]): Promise<AiInsight> {
  await delay();
  try {
    maybeFail(true, "August compliance service unavailable");
    return {
      sponsor: "august",
      timestamp: new Date().toISOString(),
      coveragePercent: 88,
      inputsUsed: ["portfolio snapshot", "transactions"],
      summaryBullets: [
        "HIGH AUDIT RISK: 92 DeFi swaps; ensure cost basis is documented.",
        "Missing 3 price data points; resolve before filing.",
        "Unclear cost basis on 1 swap (tx-5); classify or override.",
      ],
      details: "Compliance flags from August risk engine.",
    };
  } catch {
    return {
      sponsor: "august",
      timestamp: new Date().toISOString(),
      inputsUsed: ["transactions"],
      summaryBullets: [
        "Rule-based flags: Check missing prices (3 tx), unclassified (1), transfer ambiguity (2).",
      ],
      error: "August compliance service unavailable",
    };
  }
}

export async function resolveComplianceFlag(flagId: string, resolution: "fixed" | "ignored"): Promise<{ success: boolean }> {
  await delay();
  maybeFail(false, "Resolve failed");
  return { success: true };
}

export async function getComplianceReport(): Promise<ComplianceReport> {
  await delay();
  maybeFail(false, "Compliance report failed");
  return mockComplianceReport();
}
