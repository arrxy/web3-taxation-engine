import { delay, maybeFail } from "@/lib/mockApi";
import { getAssetName } from "@/lib/tokenNames";
import {
  processTransactionsAndGetProcessed,
  calculateTaxSummaryForYear,
  calculateTaxSummaryForQuarter,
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
  SimulateApiResponse,
  SimulateScenarioResult,
  SimulateAiInsights,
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
  return mockTaxReport();
}

/** Build selected token addresses for simulate API: all addresses or those matching selected symbols */
function selectedAssetAddresses(
  tokens: IngestToken[],
  assetFilter: "all" | "selected",
  selectedSymbols: string[]
): string[] {
  if (assetFilter !== "selected" || !selectedSymbols.length) {
    return tokens.map((t) => t.tokenAddress);
  }
  const set = new Set(selectedSymbols.map((s) => s.toUpperCase()));
  return tokens
    .filter((t) => set.has((t.symbol ?? t.name ?? "").toUpperCase()))
    .map((t) => t.tokenAddress);
}

/** Call backend POST /simulate via Next proxy; returns scenarioResult + aiInsights */
export async function runSimulateApi(
  wallet: { accountDetails: IngestResponse["accountDetails"]; transactions: IngestResponse["transactions"] },
  scenario: string,
  selectedAssets: string[],
  months: number,
  options?: { portfolioSummary?: unknown; selectedAssetSymbols?: string[] }
): Promise<SimulateApiResponse> {
  const body: Record<string, unknown> = {
    wallet: { accountDetails: wallet.accountDetails, transactions: wallet.transactions },
    scenario,
    selectedAssets,
    months,
  };
  if (options?.portfolioSummary != null) body.portfolioSummary = options.portfolioSummary;
  if (options?.selectedAssetSymbols != null) body.selectedAssetSymbols = options.selectedAssetSymbols;

  const res = await fetch("/api/simulate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const raw = await res.text();
  if (!res.ok) {
    let message = raw;
    try {
      const j = JSON.parse(raw);
      message = j.detail ?? j.error ?? j.message ?? message;
    } catch {
      if (raw.startsWith("<!") || raw.startsWith("<html")) {
        message = "Backend not reachable. Run the backend and ensure NEXT_PUBLIC_API_URL points to it.";
      }
    }
    throw new Error(message || `Simulate failed: ${res.status}`);
  }
  const data = raw ? JSON.parse(raw) : {};
  return {
    scenarioResult: data.scenarioResult ?? {},
    aiInsights: data.aiInsights ?? {},
    simulationComplianceInsights: data.simulationComplianceInsights ?? null,
  };
}

/** Map backend scenarioResult (e.g. sell_over_time schedule) to frontend ScenarioResult */
export function mapScenarioResultFromApi(
  api: SimulateScenarioResult,
  input: ScenarioInput,
  requestedScenario: string
): ScenarioResult {
  const runAt = new Date().toISOString();
  const schedule = api.schedule ?? [];
  const scenario = requestedScenario || api.scenario || "sell_over_time";
  const nowYear = new Date().getFullYear();
  const finalRemainingFromSchedule = schedule.length ? schedule[schedule.length - 1]?.remainingUSD ?? 0 : 0;
  const currentValue = api.portfolioValueUSD ?? api.finalPortfolioValueUSD ?? 0;
  const soldFromDelta = Math.max(0, -(api.deltaFromCurrent ?? 0));

  let byQuarter: ScenarioResult["byQuarter"] = [];
  let realizedGainsUsd = 0;
  let netProceedsUsd = 0;

  if (scenario === "hold_longer" && Array.isArray(api.portfolio) && api.portfolio.length > 0) {
    byQuarter = api.portfolio.map((p, i) => ({
      quarter: i + 1,
      year: nowYear,
      salesUsd: 0,
      taxUsd: 0,
      proceedsUsd: 0,
      holdingsRemainingUsd: p.expectedValueUSD ?? 0,
    }));
    realizedGainsUsd = 0;
    netProceedsUsd = 0;
  } else if (scenario === "sell_x" || api.scenario === "sell_x_percent") {
    const soldUsd = soldFromDelta > 0 ? soldFromDelta : Math.max(0, currentValue - (api.portfolioValueUSD ?? 0));
    byQuarter = [
      {
        quarter: 1,
        year: nowYear,
        salesUsd: soldUsd,
        taxUsd: 0,
        proceedsUsd: soldUsd,
        holdingsRemainingUsd: Math.max(0, api.portfolioValueUSD ?? finalRemainingFromSchedule),
      },
    ];
    realizedGainsUsd = soldUsd;
    netProceedsUsd = soldUsd;
  } else if (scenario === "sell_all") {
    const soldUsd = currentValue > 0 ? currentValue : schedule.reduce((s, r) => s + (r.soldUSD ?? 0), 0);
    byQuarter = [
      {
        quarter: 1,
        year: nowYear,
        salesUsd: soldUsd,
        taxUsd: 0,
        proceedsUsd: soldUsd,
        holdingsRemainingUsd: 0,
      },
    ];
    realizedGainsUsd = soldUsd;
    netProceedsUsd = soldUsd;
  } else if (schedule.length > 0) {
    const totalSoldUsd = schedule.reduce((s, r) => s + r.soldUSD, 0);
    const monthsPerQuarter = 3;
    const numQuarters = Math.ceil((api.months ?? schedule.length) / monthsPerQuarter);
    byQuarter = Array.from({ length: numQuarters }, (_, i) => {
      const startMonth = i * monthsPerQuarter + 1;
      const endMonth = Math.min((i + 1) * monthsPerQuarter, schedule.length);
      const quarterRows = schedule.filter((r) => r.month >= startMonth && r.month <= endMonth);
      const proceedsUsd = quarterRows.reduce((s, r) => s + r.soldUSD, 0);
      const lastInQuarter = quarterRows[quarterRows.length - 1];
      const holdingsRemainingUsd = lastInQuarter?.remainingUSD ?? finalRemainingFromSchedule;
      return {
        quarter: i + 1,
        year: nowYear,
        salesUsd: proceedsUsd,
        taxUsd: 0,
        proceedsUsd,
        holdingsRemainingUsd,
      };
    });
    realizedGainsUsd = totalSoldUsd;
    netProceedsUsd = totalSoldUsd;
  } else {
    const oneOff = currentValue;
    byQuarter = [
      {
        quarter: 1,
        year: nowYear,
        salesUsd: oneOff,
        taxUsd: 0,
        proceedsUsd: oneOff,
        holdingsRemainingUsd: 0,
      },
    ];
    realizedGainsUsd = oneOff;
    netProceedsUsd = oneOff;
  }

  return {
    id: `sc-${Date.now()}`,
    input,
    netProceedsUsd,
    totalTaxUsd: 0,
    realizedGainsUsd,
    effectiveRatePercent: 0,
    riskScore: 0,
    byQuarter,
    holdingsRemaining: [],
    runAt,
  };
}

/**
 * Build synthetic sell transactions for the scenario (sell_over_time: 1/n of remaining each month).
 * Matches backend selectedSelling logic so FIFO can run on scenario sales.
 */
function buildSyntheticSellsForScenario(
  snapshot: PortfolioSnapshot,
  months: number,
  selectedSymbols: string[],
  scenarioYear: number,
  scenario: string,
  sellFraction?: number
): UnifiedTransaction[] {
  if (scenario === "hold_longer") return [];

  const selectedHoldings =
    selectedSymbols.length > 0
      ? snapshot.holdings.filter((h) => selectedSymbols.some((s) => s.toUpperCase() === h.asset.toUpperCase()))
      : snapshot.holdings;
  if (selectedHoldings.length === 0) return [];

  const out: UnifiedTransaction[] = [];
  const source = "phantom" as const;
  if (scenario === "sell_all") {
    for (const h of selectedHoldings) {
      const priceUsd = h.currentPriceUsd ?? h.costBasisPerUnit ?? 1;
      const amountIn = h.amount;
      if (amountIn <= 0) continue;
      out.push({
        id: `scenario-sell-all-${h.asset}`,
        timestamp: new Date(scenarioYear, 0, 15).toISOString(),
        source,
        txType: "sell",
        assetIn: h.asset,
        amountIn,
        priceUsd,
        feeUsd: 0,
      });
    }
    return out;
  }

  if (scenario === "sell_x") {
    const fraction = Math.max(0, Math.min(1, sellFraction ?? 0.25));
    for (const h of selectedHoldings) {
      const priceUsd = h.currentPriceUsd ?? h.costBasisPerUnit ?? 1;
      const amountIn = h.amount * fraction;
      if (amountIn <= 0) continue;
      out.push({
        id: `scenario-sell-x-${h.asset}`,
        timestamp: new Date(scenarioYear, 0, 15).toISOString(),
        source,
        txType: "sell",
        assetIn: h.asset,
        amountIn,
        priceUsd,
        feeUsd: 0,
      });
    }
    return out;
  }

  const monthsToUse = Math.max(1, months);
  for (let m = 1; m <= monthsToUse; m++) {
    const frac = Math.pow(1 - 1 / monthsToUse, m - 1) * (1 / monthsToUse);
    for (const h of selectedHoldings) {
      const priceUsd = h.currentPriceUsd ?? h.costBasisPerUnit ?? 1;
      const valueUsd = h.amount * priceUsd;
      if (valueUsd <= 0) continue;
      const soldUsd = valueUsd * frac;
      const amountIn = priceUsd > 0 ? soldUsd / priceUsd : 0;
      if (amountIn <= 0) continue;
      out.push({
        id: `scenario-sell-${m}-${h.asset}`,
        timestamp: new Date(scenarioYear, m - 1, 15).toISOString(),
        source,
        txType: "sell",
        assetIn: h.asset,
        amountIn,
        priceUsd,
        feeUsd: 0,
      });
    }
  }
  return out;
}

/**
 * Compute scenario-only deltas by quarter (combined history+scenario minus baseline history).
 */
export function computeScenarioDeltasByQuarter(
  walletData: IngestResponse,
  snapshot: PortfolioSnapshot,
  apiScenarioResult: SimulateScenarioResult,
  selectedAssetSymbols: string[],
  requestedScenario: string
): { taxByQuarter: number[]; realizedGainsByQuarter: number[] } {
  const schedule = apiScenarioResult.schedule ?? [];
  const months = apiScenarioResult.months ?? (schedule.length || 12);
  const scenario = requestedScenario || apiScenarioResult.scenario || "sell_over_time";
  const quarterCountFromHoldLonger = Array.isArray(apiScenarioResult.portfolio) ? apiScenarioResult.portfolio.length : 0;
  const numQuarters =
    scenario === "hold_longer"
      ? Math.max(1, quarterCountFromHoldLonger)
      : scenario === "sell_all" || scenario === "sell_x"
        ? 1
        : Math.ceil(months / 3);
  if (scenario === "hold_longer") {
    return {
      taxByQuarter: Array(numQuarters).fill(0),
      realizedGainsByQuarter: Array(numQuarters).fill(0),
    };
  }
  const scenarioYear = new Date().getFullYear();
  const chain = walletData.transactions?.[0]?.chain ?? "solana";
  const historicalUnified = mapIngestToUnifiedTransactions(walletData.transactions ?? [], chain);
  const selectedHoldings =
    selectedAssetSymbols.length > 0
      ? snapshot.holdings.filter((h) => selectedAssetSymbols.some((s) => s.toUpperCase() === h.asset.toUpperCase()))
      : snapshot.holdings;
  const selectedTotalValueUsd = selectedHoldings.reduce((sum, h) => sum + h.amount * (h.currentPriceUsd ?? h.costBasisPerUnit ?? 0), 0);
  const sellFractionFromApi =
    scenario === "sell_x"
      ? Math.max(
          0,
          Math.min(1, selectedTotalValueUsd > 0 ? Math.max(0, -(apiScenarioResult.deltaFromCurrent ?? 0)) / selectedTotalValueUsd : 0)
        )
      : undefined;
  const syntheticSells = buildSyntheticSellsForScenario(
    snapshot,
    months,
    selectedAssetSymbols.length > 0 ? selectedAssetSymbols : snapshot.holdings.map((h) => h.asset),
    scenarioYear,
    scenario,
    sellFractionFromApi
  );
  const combinedTx = [...historicalUnified, ...syntheticSells];
  if (combinedTx.length === 0) {
    return {
      taxByQuarter: Array(numQuarters).fill(0),
      realizedGainsByQuarter: Array(numQuarters).fill(0),
    };
  }
  try {
    const baselineProcessed = processTransactionsAndGetProcessed(historicalUnified);
    const combinedProcessed = processTransactionsAndGetProcessed(combinedTx);
    const taxByQuarter: number[] = [];
    const realizedGainsByQuarter: number[] = [];
    for (let q = 1; q <= numQuarters; q++) {
      const baselineSummary = calculateTaxSummaryForQuarter(baselineProcessed, scenarioYear, q);
      const combinedSummary = calculateTaxSummaryForQuarter(combinedProcessed, scenarioYear, q);
      const taxDelta = Math.round((combinedSummary.estimatedTaxUsd - baselineSummary.estimatedTaxUsd) * 100) / 100;
      const gainsDelta = Math.round((combinedSummary.realizedGainsUsd - baselineSummary.realizedGainsUsd) * 100) / 100;
      taxByQuarter.push(taxDelta);
      realizedGainsByQuarter.push(gainsDelta);
    }
    const hasMeaningfulDelta =
      taxByQuarter.some((v) => Math.abs(v) > 0.01) || realizedGainsByQuarter.some((v) => Math.abs(v) > 0.01);
    if (!hasMeaningfulDelta) {
      return estimateScenarioDeltasFromSnapshot(
        selectedHoldings,
        selectedTotalValueUsd,
        apiScenarioResult,
        scenario,
        months,
        numQuarters
      );
    }
    return { taxByQuarter, realizedGainsByQuarter };
  } catch {
    return estimateScenarioDeltasFromSnapshot(
      selectedHoldings,
      selectedTotalValueUsd,
      apiScenarioResult,
      scenario,
      months,
      numQuarters
    );
  }
}

function scenarioSoldUsdByQuarter(
  apiScenarioResult: SimulateScenarioResult,
  scenario: string,
  months: number,
  numQuarters: number,
  selectedTotalValueUsd: number
): number[] {
  if (scenario === "hold_longer") return Array(numQuarters).fill(0);
  if (scenario === "sell_all") return [Math.max(0, selectedTotalValueUsd), ...Array(Math.max(0, numQuarters - 1)).fill(0)];
  if (scenario === "sell_x") {
    const soldUsd = Math.max(0, -(apiScenarioResult.deltaFromCurrent ?? 0));
    return [soldUsd, ...Array(Math.max(0, numQuarters - 1)).fill(0)];
  }
  const schedule = apiScenarioResult.schedule ?? [];
  if (schedule.length === 0) return Array(numQuarters).fill(0);
  return Array.from({ length: numQuarters }, (_, i) => {
    const startMonth = i * 3 + 1;
    const endMonth = Math.min((i + 1) * 3, months);
    return schedule
      .filter((r) => r.month >= startMonth && r.month <= endMonth)
      .reduce((sum, r) => sum + (r.soldUSD ?? 0), 0);
  });
}

function estimateScenarioDeltasFromSnapshot(
  selectedHoldings: Holding[],
  selectedTotalValueUsd: number,
  apiScenarioResult: SimulateScenarioResult,
  scenario: string,
  months: number,
  numQuarters: number
): { taxByQuarter: number[]; realizedGainsByQuarter: number[] } {
  if (selectedTotalValueUsd <= 0) {
    return {
      taxByQuarter: Array(numQuarters).fill(0),
      realizedGainsByQuarter: Array(numQuarters).fill(0),
    };
  }

  const soldByQuarter = scenarioSoldUsdByQuarter(
    apiScenarioResult,
    scenario,
    months,
    numQuarters,
    selectedTotalValueUsd
  );

  const now = Date.now();
  const oneYearMs = 365 * 24 * 60 * 60 * 1000;
  const taxByQuarter: number[] = [];
  const realizedGainsByQuarter: number[] = [];

  for (let i = 0; i < soldByQuarter.length; i++) {
    const soldUsd = Math.max(0, soldByQuarter[i] ?? 0);
    let gainsUsd = 0;
    let taxUsd = 0;

    for (const h of selectedHoldings) {
      const price = h.currentPriceUsd ?? h.costBasisPerUnit ?? 0;
      const valueUsd = h.amount * price;
      if (valueUsd <= 0 || price <= 0) continue;

      const weight = valueUsd / selectedTotalValueUsd;
      const soldForHoldingUsd = soldUsd * weight;
      const gainRatio = Math.max(0, (price - (h.costBasisPerUnit ?? price)) / price);
      const gainUsd = soldForHoldingUsd * gainRatio;
      gainsUsd += gainUsd;

      const acq = h.acquisitionDate ? new Date(h.acquisitionDate).getTime() : NaN;
      const isLongTerm = Number.isFinite(acq) && now - acq >= oneYearMs;
      const rate = isLongTerm ? TAX_RATES.longTerm : TAX_RATES.shortTerm;
      taxUsd += gainUsd * rate;
    }

    taxByQuarter.push(Math.round(taxUsd * 100) / 100);
    realizedGainsByQuarter.push(Math.round(gainsUsd * 100) / 100);
  }

  return { taxByQuarter, realizedGainsByQuarter };
}

function computeScenarioRiskScore(result: ScenarioResult): number {
  const grossProceeds = result.byQuarter.reduce((sum, q) => sum + q.proceedsUsd, 0);
  if (grossProceeds <= 0) return 10;

  const maxQuarterProceeds = result.byQuarter.reduce((m, q) => Math.max(m, q.proceedsUsd), 0);
  const concentration = maxQuarterProceeds / grossProceeds; // 0..1
  const taxDrag = result.totalTaxUsd > 0 ? Math.min(1, result.totalTaxUsd / grossProceeds) : 0;
  const effectiveRateNorm = Math.min(1, Math.max(0, result.effectiveRatePercent / 40));

  const weighted =
    concentration * 0.45 +
    taxDrag * 0.35 +
    effectiveRateNorm * 0.20;
  return Math.round(Math.max(0, Math.min(100, weighted * 100)));
}

/** Apply computed scenario deltas to ScenarioResult. */
function applyScenarioDeltasToResult(
  result: ScenarioResult,
  taxByQuarter: number[],
  realizedGainsByQuarter: number[]
): ScenarioResult {
  const byQuarter = result.byQuarter.map((q, i) => ({
    ...q,
    taxUsd: taxByQuarter[i] ?? 0,
    salesUsd: realizedGainsByQuarter[i] ?? 0,
  }));
  const totalTaxUsd = taxByQuarter.reduce((s, t) => s + t, 0);
  const realizedGainsUsd = realizedGainsByQuarter.reduce((s, g) => s + g, 0);
  const grossProceedsUsd = byQuarter.reduce((sum, q) => sum + q.proceedsUsd, 0);
  const netProceedsUsd = Math.max(0, grossProceedsUsd - totalTaxUsd);
  const effectiveRatePercent =
    realizedGainsUsd > 0 ? Math.round((totalTaxUsd / realizedGainsUsd) * 10000) / 100 : 0;
  const merged: ScenarioResult = {
    ...result,
    byQuarter,
    totalTaxUsd,
    netProceedsUsd,
    realizedGainsUsd,
    effectiveRatePercent,
  };
  return {
    ...merged,
    riskScore: computeScenarioRiskScore(merged),
  };
}

/** Detect old backend "add API key" placeholder text so we can replace with data-driven content */
function isApiKeyPlaceholder(ai: SimulateAiInsights): boolean {
  const s = [ai.risk_summary, ai.exposure_analysis, ai.behavioral_insights].filter(Boolean).join(" ");
  return /NEMOTRON_API_KEY|Set the key in|requires Nemotron API|Portfolio analysis unavailable without/i.test(s);
}

/** Build data-driven fallback insights from scenario result when backend returns placeholders */
function buildClientFallbackInsights(apiScenarioResult: SimulateScenarioResult, result: ScenarioResult): SimulateAiInsights {
  const schedule = apiScenarioResult.schedule ?? [];
  const months = apiScenarioResult.months ?? schedule.length ?? 12;
  const finalRemaining = schedule.length > 0 ? schedule[schedule.length - 1]?.remainingUSD : apiScenarioResult.finalPortfolioValueUSD;
  const totalSold = schedule.reduce((s, r) => s + (r.soldUSD ?? 0), 0);
  const fmt = (n: number) => (n >= 1e3 ? (n / 1e3).toFixed(2) + "k" : n.toFixed(2));

  const risk_summary =
    totalSold > 0
      ? `Scenario sells ~$${fmt(totalSold)} over ${months} months. Remaining value ~$${fmt(finalRemaining ?? 0)}. Estimated tax from scenario: $${fmt(result.totalTaxUsd)}.`
      : "Run a scenario with a connected wallet to see risk and tax context.";

  const exposure_analysis =
    (apiScenarioResult.tokens?.length ?? 0) > 0
      ? `Assets in scenario: ${(apiScenarioResult.tokens ?? []).join(", ")}. Consider rebalancing if overly concentrated.`
      : "Add a wallet and run a scenario to see exposure.";

  const behavioral_insights =
    "Spreading sales across quarters can help manage tax burden. Consider holding assets over 12 months for long-term capital gains rates.";

  const actionable_insights = [
    "Review cost basis before year-end to optimize tax.",
    "Hold assets over 12 months where possible for lower long-term rates.",
    "Spread sales across quarters to smooth tax and bracket impact.",
  ];

  return { risk_summary, behavioral_insights, exposure_analysis, actionable_insights };
}

/** Normalize aiInsights: if backend returned { raw: "json string" } or a field contains full JSON, parse into expected shape */
function normalizeAiInsights(ai: SimulateAiInsights): SimulateAiInsights {
  const fromRaw = (s: string | undefined): SimulateAiInsights | null => {
    if (s == null || typeof s !== "string") return null;
    const t = s.trim();
    if (!t.startsWith("{")) return null;
    try {
      const parsed = JSON.parse(t) as SimulateAiInsights;
      if (parsed && typeof parsed === "object") return parsed;
    } catch {
      // ignore
    }
    return null;
  };

  if (ai.raw && typeof ai.raw === "string") {
    const parsed = fromRaw(ai.raw);
    if (parsed) {
      return {
        risk_summary: parsed.risk_summary ?? ai.risk_summary,
        behavioral_insights: parsed.behavioral_insights ?? ai.behavioral_insights,
        exposure_analysis: parsed.exposure_analysis ?? ai.exposure_analysis,
        actionable_insights: Array.isArray(parsed.actionable_insights) ? parsed.actionable_insights : ai.actionable_insights,
      };
    }
  }
  if (ai.risk_summary && typeof ai.risk_summary === "string") {
    const parsed = fromRaw(ai.risk_summary);
    if (parsed) return parsed;
  }
  return ai;
}

/** Ensure a string is a single insight, not the whole JSON object (don't show raw JSON as one bullet) */
function toBullet(s: string | undefined): string[] {
  if (s == null || typeof s !== "string") return [];
  const t = s.trim();
  if (!t) return [];
  if (t.startsWith("{") && t.includes("risk_summary")) return [];
  return [t];
}

/** Map backend aiInsights to Strategy (claude), Forecast (nemotron), Compliance (august) tabs */
export function mapAiInsightsToTabs(ai: SimulateAiInsights | null | undefined): {
  claude: AiInsight;
  nemotron: AiInsight;
  august: AiInsight;
} {
  const ts = new Date().toISOString();
  const normalized = normalizeAiInsights(ai ?? {});

  const claudeBullets = Array.isArray(normalized.actionable_insights)
    ? normalized.actionable_insights.filter((b) => typeof b === "string" && !b.trim().startsWith("{"))
    : toBullet(normalized.risk_summary);
  const nemotronBullets = [...toBullet(normalized.risk_summary), ...toBullet(normalized.exposure_analysis)].filter(Boolean);
  const augustBullets = toBullet(normalized.behavioral_insights);
  const rawFallback = typeof normalized.raw === "string" && normalized.raw.trim() ? [normalized.raw.trim().slice(0, 500)] : [];

  const claude: AiInsight = {
    sponsor: "claude",
    timestamp: ts,
    inputsUsed: ["scenario result", "ai insights"],
    summaryBullets: claudeBullets.length > 0 ? claudeBullets : rawFallback.length > 0 ? rawFallback : ["Run a scenario to see strategy insights."],
  };
  const nemotron: AiInsight = {
    sponsor: "nemotron",
    timestamp: ts,
    inputsUsed: ["portfolio", "scenario", "ai insights"],
    summaryBullets: nemotronBullets.length > 0 ? nemotronBullets : rawFallback.length > 0 ? rawFallback : ["Run a scenario to see forecast insights."],
  };
  const august: AiInsight = {
    sponsor: "august",
    timestamp: ts,
    inputsUsed: ["transactions", "ai insights"],
    summaryBullets: augustBullets.length > 0 ? augustBullets : rawFallback.length > 0 ? rawFallback : ["Run a scenario to see compliance insights."],
  };
  return { claude, nemotron, august };
}

export async function runScenarioSimulation(
  input: ScenarioInput,
  walletData?: IngestResponse | null
): Promise<{
  result: ScenarioResult;
  claude: AiInsight | null;
  nemotron: AiInsight | null;
  august: AiInsight | null;
}> {
  if (walletData?.accountDetails?.tokens && walletData?.transactions) {
    try {
      const tokens = walletData.accountDetails.tokens;
      const selectedAddresses = selectedAssetAddresses(
        tokens,
        input.assetFilter ?? "all",
        input.selectedAssets ?? []
      );
      const months = input.timeRangeMonths ?? 12;
      const scenario = input.preset ?? "sell_over_time";

      const snapshot = ingestToPortfolioSnapshot(walletData);
      const portfolioSummary = {
        totalValueUsd: snapshot.totalValueUsd,
        unrealizedGainsUsd: snapshot.unrealizedGainsUsd,
        realizedGainsYtdUsd: snapshot.realizedGainsYtdUsd,
        estimatedTaxYtdUsd: snapshot.estimatedTaxIfSellNowUsd,
        holdings: snapshot.holdings.map((h) => ({
          asset: h.asset,
          amount: h.amount,
          costBasisUsd: h.costBasisUsd,
          unrealizedGainUsd: h.unrealizedGainUsd,
          unrealizedGainPercent: h.unrealizedGainPercent,
          acquisitionDate: h.acquisitionDate,
        })),
      };
      const selectedAssetSymbols =
        input.assetFilter === "all"
          ? snapshot.holdings.map((h) => h.asset)
          : (input.selectedAssets ?? []);

      const { scenarioResult, aiInsights, simulationComplianceInsights } = await runSimulateApi(
        { accountDetails: walletData.accountDetails, transactions: walletData.transactions },
        scenario,
        selectedAddresses,
        months,
        { portfolioSummary, selectedAssetSymbols }
      );
      let result = mapScenarioResultFromApi(scenarioResult, input, scenario);
      const deltas = computeScenarioDeltasByQuarter(
        walletData,
        snapshot,
        scenarioResult,
        selectedAssetSymbols,
        scenario
      );
      result = applyScenarioDeltasToResult(result, deltas.taxByQuarter, deltas.realizedGainsByQuarter);
      let insightsToUse = aiInsights ?? {};
      if (isApiKeyPlaceholder(insightsToUse as SimulateAiInsights)) {
        insightsToUse = buildClientFallbackInsights(scenarioResult, result);
      }
      const tabs = mapAiInsightsToTabs(insightsToUse);
      const august =
        simulationComplianceInsights?.complianceBullets?.length > 0
          ? {
              sponsor: "august" as const,
              timestamp: new Date().toISOString(),
              inputsUsed: ["simulation result", "Claude compliance"],
              summaryBullets: simulationComplianceInsights.complianceBullets,
            }
          : tabs.august;
      return {
        result,
        claude: tabs.claude,
        nemotron: tabs.nemotron,
        august,
      };
    } catch (err) {
      console.error("Simulate API failed", err);
      throw err instanceof Error ? err : new Error("Simulation failed");
    }
  }
  throw new Error("Wallet data is required for simulation. Import a wallet and select scenario inputs.");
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
  portfolio: PortfolioSnapshot,
  scenario: ScenarioResult | null,
  prices: { asset: string; date: string; priceUsd: number }[]
): Promise<AiInsight> {
  try {
    const res = await fetch("/api/nemotron", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        portfolio: {
          totalValueUsd: portfolio.totalValueUsd,
          unrealizedGainsUsd: portfolio.unrealizedGainsUsd,
          realizedGainsYtdUsd: portfolio.realizedGainsYtdUsd,
          estimatedTaxYtdUsd: portfolio.estimatedTaxIfSellNowUsd,
          dataCoveragePercent: portfolio.dataCoveragePercent,
          holdings: portfolio.holdings.map((h) => ({
            asset: h.asset,
            amount: h.amount,
            costBasisUsd: h.costBasisUsd,
            currentPriceUsd: h.currentPriceUsd,
            unrealizedGainUsd: h.unrealizedGainUsd,
          })),
        },
        scenario: scenario ?? null,
        prices: prices.slice(0, 100),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      return {
        sponsor: "nemotron",
        timestamp: new Date().toISOString(),
        inputsUsed: ["portfolio snapshot"],
        summaryBullets: ["AI insights unavailable. Try again later."],
        error: data?.error ?? data?.detail ?? "Nemotron inference unavailable",
      };
    }
    return data as AiInsight;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Request failed";
    return {
      sponsor: "nemotron",
      timestamp: new Date().toISOString(),
      inputsUsed: ["portfolio snapshot"],
      summaryBullets: ["AI insights unavailable. Using fallback."],
      error: message,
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
        "Prefer long-term holding (>12 months) for lower rates.",
        "Spread sales across quarters to manage bracket.",
      ],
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

type ComplianceApiSummary = {
  totalTransactions?: number;
  totalBuyUSD?: number;
  totalSellUSD?: number;
  sellCount?: number;
  swapCount?: number;
  transferCount?: number;
  highFrequencyTrader?: boolean;
  hasTaxableEvents?: boolean;
  suspiciousCount?: number;
  missingValueTrailCount?: number;
  missingIdentityTrailCount?: number;
  unknownTypeCount?: number;
  futureDatedCount?: number;
  largeMovementCount?: number;
  complianceScore?: number;
  auditScore?: number;
  suspiciousTransactions?: Array<{
    txHash?: string;
    txType?: string;
    reason?: string;
    riskLevel?: "high" | "medium" | "low";
    amountUSD?: number;
    timestamp?: number;
  }>;
};

type ComplianceApiResponse = {
  financialYear?: string;
  walletAddress?: string;
  complianceSummary?: ComplianceApiSummary;
  complianceInsights?: string | Record<string, unknown>;
  availableFinancialYears?: number[];
};

export type ComplianceDetails = {
  report: ComplianceReport;
  financialYear: string;
  insightBullets: string[];
  availableFinancialYears?: number[];
};

function parseComplianceInsightBullets(raw: unknown): string[] {
  if (raw == null) return [];
  if (typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    const buckets = [
      "auditorOpinion",
      "suspiciousActivityFindings",
      "complianceOverview",
      "taxableEventsDetected",
      "complianceRiskFlags",
      "requiredActions",
      "usLawReferences",
    ];
    const out: string[] = [];
    for (const k of buckets) {
      if (k === "auditorOpinion" && typeof obj[k] === "string" && obj[k]!.trim()) {
        out.push(obj[k] as string);
        continue;
      }
      const arr = obj[k];
      if (Array.isArray(arr)) {
        for (const v of arr) {
          if (typeof v === "string" && v.trim()) out.push(v.trim());
        }
      }
    }
    return out;
  }
  if (typeof raw !== "string" || !raw.trim()) return [];
  const text = raw.trim();
  if (text.startsWith("{")) {
    try {
      return parseComplianceInsightBullets(JSON.parse(text));
    } catch {
      return [text];
    }
  }
  return text
    .split(/\n+/)
    .map((s) => s.replace(/^[-*\d.)\s]+/, "").trim())
    .filter(Boolean);
}

function mapComplianceToReport(
  walletData: IngestResponse,
  summary: ComplianceApiSummary,
  insightBullets: string[]
): ComplianceReport {
  const txs = walletData.transactions ?? [];
  const totalTransactions = Number(summary.totalTransactions ?? txs.length);
  const totalSellUSD = Number(summary.totalSellUSD ?? 0);
  const sellCount = Number(summary.sellCount ?? 0);
  const swapCount = Number(summary.swapCount ?? 0);
  const transferCountFromSummary = Number(summary.transferCount ?? 0);
  const highFrequencyTrader = Boolean(summary.highFrequencyTrader);
  const hasTaxableEvents = Boolean(summary.hasTaxableEvents ?? (sellCount + swapCount > 0));
  const suspiciousCountFromSummary = Number(summary.suspiciousCount ?? 0);
  const missingValueTrailFromSummary = Number(summary.missingValueTrailCount ?? 0);
  const missingIdentityTrailFromSummary = Number(summary.missingIdentityTrailCount ?? 0);
  const unknownTypeFromSummary = Number(summary.unknownTypeCount ?? 0);
  const largeMovementCount = Number(summary.largeMovementCount ?? 0);

  const txId = (tx: IngestTransaction, idx: number): string => tx.txHash ?? `no-hash-${idx + 1}`;
  const missingPriceTxs = txs.filter((tx) => {
    if (tx.txType === "buy") return !(Number(tx.assetInUSD ?? 0) > 0);
    if (tx.txType === "sell") return !(Number(tx.assetOutUSD ?? 0) > 0);
    if (tx.txType === "swap") return !(Number(tx.assetInUSD ?? 0) > 0) || !(Number(tx.assetOutUSD ?? 0) > 0);
    return false;
  });
  const missingPriceCount = missingPriceTxs.length;
  const missingValueTrailTxs = txs.filter((tx) => {
    if (tx.txType === "buy") return !(Number(tx.assetInUSD ?? 0) > 0);
    if (tx.txType === "sell") return !(Number(tx.assetOutUSD ?? 0) > 0);
    if (tx.txType === "swap") return !(Number(tx.assetInUSD ?? 0) > 0) || !(Number(tx.assetOutUSD ?? 0) > 0);
    return false;
  });

  const unclassifiedTxs = txs.filter((tx) => {
    const t = tx.txType;
    return t !== "buy" && t !== "sell" && t !== "swap" && t !== "transfer";
  });
  const unclassifiedTxCount = unclassifiedTxs.length;

  const transferTxs = txs.filter((tx) => tx.txType === "transfer");
  const transferAmbiguityCount = transferCountFromSummary || transferTxs.length;

  const hashCounts: Record<string, number> = {};
  const duplicateTxIds: string[] = [];
  for (const tx of txs) {
    const k = (tx.txHash ?? "").toLowerCase();
    if (!k) continue;
    hashCounts[k] = (hashCounts[k] ?? 0) + 1;
  }
  for (let i = 0; i < txs.length; i++) {
    const tx = txs[i];
    const k = (tx.txHash ?? "").toLowerCase();
    if (!k) continue;
    if ((hashCounts[k] ?? 0) > 1) duplicateTxIds.push(txId(tx, i));
  }
  const duplicateCount = Object.values(hashCounts).reduce((sum, n) => sum + (n > 1 ? n - 1 : 0), 0);
  const suspiciousTxIds = (summary.suspiciousTransactions ?? [])
    .map((s, i) => {
      const h = (s.txHash ?? "").trim();
      return h || `no-hash-suspicious-${i + 1}`;
    })
    .filter(Boolean);
  const fallbackTxIds = txs.slice(0, 20).map((tx, i) => txId(tx, i));
  const impactMinBase = Math.round(totalSellUSD * 0.01);
  const impactMaxBase = Math.round(Math.max(totalSellUSD * 0.05, impactMinBase));

  const total = Math.max(1, totalTransactions);
  const taxableRatio = (sellCount + swapCount) / total;
  const fallbackAuditRiskScore = Math.round(
    Math.max(
      0,
      Math.min(
        100,
        20 +
          taxableRatio * 30 +
          (highFrequencyTrader ? 15 : 0) +
          Math.min(16, missingPriceCount * 3) +
          Math.min(12, unclassifiedTxCount * 4) +
          Math.min(8, transferAmbiguityCount * 2) +
          Math.min(8, duplicateCount * 3) +
          Math.min(10, missingIdentityTrailFromSummary * 3) +
          Math.min(8, unknownTypeFromSummary * 2) +
          Math.min(8, largeMovementCount * 2)
      )
    )
  );
  const auditRiskScore = Number.isFinite(Number(summary.auditScore))
    ? Math.max(0, Math.min(100, Number(summary.auditScore)))
    : fallbackAuditRiskScore;
  const complianceScore = Number.isFinite(Number(summary.complianceScore))
    ? Math.max(0, Math.min(100, Number(summary.complianceScore)))
    : Math.max(0, 100 - auditRiskScore);

  const flags: RiskFlag[] = [];
  if (missingPriceCount > 0) {
    flags.push({
      id: "rf-missing-price",
      category: "missing_price",
      severity: missingPriceCount > 5 ? "high" : "medium",
      title: "Missing USD prices detected",
      description: `Found ${missingPriceCount} transaction(s) with incomplete USD valuation needed for tax reporting.`,
      impactedEstimateMinUsd: Math.round(totalSellUSD * 0.01),
      impactedEstimateMaxUsd: Math.round(totalSellUSD * 0.05),
      txIds: missingPriceTxs.map((tx, i) => txId(tx, i)).slice(0, 20),
    });
  }
  if (unclassifiedTxCount > 0) {
    flags.push({
      id: "rf-unclassified",
      category: "unclassified_tx",
      severity: unclassifiedTxCount > 3 ? "high" : "medium",
      title: "Unclassified transaction activity",
      description: `${unclassifiedTxCount} transaction(s) are missing a clear taxable classification.`,
      impactedEstimateMinUsd: impactMinBase,
      impactedEstimateMaxUsd: impactMaxBase,
      txIds: unclassifiedTxs.map((tx, i) => txId(tx, i)).slice(0, 20),
    });
  }
  if (transferAmbiguityCount > 0) {
    flags.push({
      id: "rf-transfer",
      category: "transfer_ambiguity",
      severity: transferAmbiguityCount > 5 ? "medium" : "low",
      title: "Transfer ownership ambiguity",
      description: `${transferAmbiguityCount} transfer transaction(s) may require ownership linkage evidence.`,
      impactedEstimateMinUsd: impactMinBase,
      impactedEstimateMaxUsd: impactMaxBase,
      txIds: transferTxs.map((tx, i) => txId(tx, i)).slice(0, 20),
    });
  }
  if (duplicateCount > 0) {
    flags.push({
      id: "rf-duplicate",
      category: "duplicate",
      severity: duplicateCount > 2 ? "medium" : "low",
      title: "Potential duplicate transaction records",
      description: `${duplicateCount} duplicate transaction hash occurrence(s) were found.`,
      impactedEstimateMinUsd: impactMinBase,
      impactedEstimateMaxUsd: impactMaxBase,
      txIds: duplicateTxIds.slice(0, 20),
    });
  }
  if (highFrequencyTrader) {
    flags.push({
      id: "rf-high-frequency",
      category: "other",
      severity: "medium",
      title: "High-frequency taxable activity",
      description: "Trading volume exceeds the high-frequency threshold and may require stronger supporting records.",
      impactedEstimateMinUsd: impactMinBase,
      impactedEstimateMaxUsd: impactMaxBase,
      txIds: fallbackTxIds,
    });
  }
  if (hasTaxableEvents && flags.length === 0) {
    flags.push({
      id: "rf-taxable-events",
      category: "other",
      severity: "low",
      title: "Taxable events present",
      description: "Sell/swap activity detected. Keep complete evidence for cost basis and proceeds.",
      impactedEstimateMinUsd: impactMinBase,
      impactedEstimateMaxUsd: impactMaxBase,
      txIds: fallbackTxIds,
    });
  }
  if (suspiciousCountFromSummary > 0) {
    flags.push({
      id: "rf-suspicious",
      category: "other",
      severity: suspiciousCountFromSummary > 5 ? "high" : "medium",
      title: "Suspicious transaction patterns detected",
      description: `${suspiciousCountFromSummary} transaction(s) were flagged for missing trail evidence or elevated compliance risk patterns.`,
      impactedEstimateMinUsd: impactMinBase,
      impactedEstimateMaxUsd: impactMaxBase,
      txIds: (suspiciousTxIds.length > 0 ? suspiciousTxIds : fallbackTxIds).slice(0, 20),
    });
  }
  if (missingValueTrailFromSummary > 0) {
    flags.push({
      id: "rf-value-trail",
      category: "missing_price",
      severity: missingValueTrailFromSummary > 3 ? "high" : "medium",
      title: "Insufficient value trail support",
      description: `${missingValueTrailFromSummary} transaction(s) are missing required USD value traceability for audit defense.`,
      impactedEstimateMinUsd: impactMinBase,
      impactedEstimateMaxUsd: impactMaxBase,
      txIds: missingValueTrailTxs.map((tx, i) => txId(tx, i)).slice(0, 20),
    });
  }
  if (missingIdentityTrailFromSummary > 0) {
    flags.push({
      id: "rf-identity-trail",
      category: "other",
      severity: "high",
      title: "Missing transaction identity trail",
      description: `${missingIdentityTrailFromSummary} transaction(s) are missing hash-level identity records.`,
      impactedEstimateMinUsd: impactMinBase,
      impactedEstimateMaxUsd: impactMaxBase,
      txIds: fallbackTxIds,
    });
  }
  if (insightBullets.length > 0) {
    flags.push({
      id: "rf-ai-insight",
      category: "other",
      severity: "low",
      title: "AI compliance context",
      description: insightBullets.slice(0, 2).join(" "),
      impactedEstimateMinUsd: impactMinBase,
      impactedEstimateMaxUsd: impactMaxBase,
      txIds: fallbackTxIds,
    });
  }

  return {
    asOf: new Date().toISOString(),
    complianceScore,
    auditRiskScore,
    flags,
    missingPriceCount,
    unclassifiedTxCount,
    transferAmbiguityCount,
  };
}

export async function getComplianceDetails(
  walletData: IngestResponse,
  fyStartYear?: number,
  walletAddress?: string | null
): Promise<ComplianceDetails> {
  const sanitizeAddress = (v: string) => {
    const t = (v ?? "").trim();
    if (!t) return "";
    if (t === "WALLET_NOT_PROVIDED" || t.toLowerCase() === "not provided") return "";
    return t;
  };
  const resolvedWalletAddress =
    sanitizeAddress(walletAddress ?? "") ||
    sanitizeAddress(walletData.accountDetails?.walletAddress ?? "") ||
    sanitizeAddress(walletData.accountDetails?.address ?? "") ||
    sanitizeAddress((walletData as unknown as { walletAddress?: string })?.walletAddress ?? "") ||
    sanitizeAddress((walletData as unknown as { address?: string })?.address ?? "") ||
    "WALLET_NOT_PROVIDED";
  const res = await fetch("/api/compliance", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ wallet: walletData, fyStartYear, walletAddress: resolvedWalletAddress }),
  });
  const raw = await res.text();
  if (!res.ok) {
    let message = raw;
    try {
      const j = JSON.parse(raw);
      message = j.detail ?? j.error ?? j.message ?? message;
    } catch {
      if (raw.startsWith("<!") || raw.startsWith("<html")) {
        message = "Backend not reachable. Run the backend and ensure NEXT_PUBLIC_API_URL points to it.";
      }
    }
    throw new Error(message || `Compliance failed: ${res.status}`);
  }
  const data = (raw ? JSON.parse(raw) : {}) as ComplianceApiResponse;
  const summary = data.complianceSummary ?? {};
  const insightBullets = parseComplianceInsightBullets(data.complianceInsights);
  const report = mapComplianceToReport(walletData, summary, insightBullets);
  return {
    report,
    financialYear: data.financialYear ?? "Current FY",
    insightBullets,
    availableFinancialYears: data.availableFinancialYears ?? [],
  };
}

export async function downloadCompliancePdf(
  walletData: IngestResponse,
  fyStartYear?: number,
  walletAddress?: string | null
): Promise<Blob> {
  const sanitizeAddress = (v: string) => {
    const t = (v ?? "").trim();
    if (!t) return "";
    if (t === "WALLET_NOT_PROVIDED" || t.toLowerCase() === "not provided") return "";
    return t;
  };
  const resolvedWalletAddress =
    sanitizeAddress(walletAddress ?? "") ||
    sanitizeAddress(walletData.accountDetails?.walletAddress ?? "") ||
    sanitizeAddress(walletData.accountDetails?.address ?? "") ||
    sanitizeAddress((walletData as unknown as { walletAddress?: string })?.walletAddress ?? "") ||
    sanitizeAddress((walletData as unknown as { address?: string })?.address ?? "") ||
    "WALLET_NOT_PROVIDED";
  const res = await fetch("/api/compliance/download", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ wallet: walletData, fyStartYear, walletAddress: resolvedWalletAddress }),
  });
  if (!res.ok) {
    const raw = await res.text();
    throw new Error(raw || `Compliance PDF download failed: ${res.status}`);
  }
  return res.blob();
}

export async function getComplianceReport(walletData?: IngestResponse | null): Promise<ComplianceReport> {
  if (!walletData) {
    await delay();
    maybeFail(false, "Compliance report failed");
    return mockComplianceReport();
  }
  const details = await getComplianceDetails(walletData);
  return details.report;
}
