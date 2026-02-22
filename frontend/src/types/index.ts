// Unified transaction schema (normalized)
export type TxType = "buy" | "sell" | "swap" | "transfer_in" | "transfer_out" | "deposit" | "withdrawal" | "staking_reward" | "unknown";

export interface Transaction {
  id: string;
  timestamp: string; // ISO
  assetIn: string;
  assetOut: string;
  amountIn: number;
  amountOut: number;
  priceUsd?: number;
  /** Price per unit of the token received (bought) when applicable: assetInUSD/amountOut */
  priceBoughtPerUnit?: number;
  /** USD invested (e.g. for buy) from assetInUSD */
  amountInvestedUsd?: number;
  /** USD received (e.g. for sell) from assetOutUSD */
  amountReceivedUsd?: number;
  fee?: number;
  feeAsset?: string;
  source: "binance" | "phantom" | "jupiter" | "manual";
  txType: TxType;
  txHash?: string;
  classificationConfidence?: number;
  priceSource?: "truemarkets" | "manual" | "exchange";
  priceSourceTimestamp?: string;
  rawRow?: Record<string, unknown>;
  normalizedRow?: Record<string, unknown>;
  taxLotMatchExplanation?: string;
}

export interface Holding {
  asset: string;
  amount: number;
  costBasisUsd: number;
  costBasisPerUnit: number;
  currentPriceUsd?: number;
  unrealizedGainUsd: number;
  unrealizedGainPercent: number;
  acquisitionDate?: string;
  lotIds?: string[];
  /** Unique id (e.g. token address) for list keys; avoids duplicate keys when asset symbol repeats */
  id?: string;
}

export interface PortfolioSnapshot {
  asOf: string; // ISO
  totalValueUsd: number;
  holdings: Holding[];
  unrealizedGainsUsd: number;
  realizedGainsYtdUsd: number;
  estimatedTaxIfSellNowUsd: number;
  dataCoveragePercent: number;
  pricedCount: number;
  missingPriceCount: number;
}

export interface TaxReport {
  asOf: string;
  shortTermGainsUsd: number;
  longTermGainsUsd: number;
  totalRealizedGainsUsd: number;
  estimatedTaxOwedUsd: number;
  effectiveRatePercent: number;
  byAsset: { asset: string; shortTerm: number; longTerm: number }[];
}

export type ScenarioPreset = "sell_all" | "sell_over_time" | "hold_longer";

export type TimeRangeMonths = 3 | 6 | 9 | 12;

export interface ScenarioInput {
  preset?: ScenarioPreset;
  timeRangeMonths?: TimeRangeMonths;
  startDate: string;
  horizonQuarters: 1 | 2 | 3 | 4;
  scheduleByQuarter?: number[]; // e.g. [25,25,25,25] = sell 25% each quarter
  assetFilter: "all" | "selected";
  selectedAssets?: string[];
  minimizeTax: boolean;
  maximizeProceeds: boolean;
  onlySellLongTermEligible: boolean;
  filingStatus?: string;
}

export interface ScenarioResult {
  id: string;
  input: ScenarioInput;
  netProceedsUsd: number;
  totalTaxUsd: number;
  realizedGainsUsd: number;
  effectiveRatePercent: number;
  riskScore: number; // 0-100
  byQuarter: {
    quarter: number;
    year: number;
    salesUsd: number;
    taxUsd: number;
    proceedsUsd: number;
    holdingsRemainingUsd: number;
  }[];
  holdingsRemaining: Holding[];
  runAt: string;
}

export type RiskCategory = "missing_price" | "unclassified_tx" | "transfer_ambiguity" | "duplicate" | "wash_sale" | "other";

export interface RiskFlag {
  id: string;
  category: RiskCategory;
  severity: "high" | "medium" | "low";
  title: string;
  description: string;
  impactedEstimateMinUsd?: number;
  impactedEstimateMaxUsd?: number;
  txIds?: string[];
  resolution?: "fixed" | "ignored" | "pending";
  resolvedAt?: string;
}

export interface ComplianceReport {
  asOf: string;
  complianceScore?: number;
  auditRiskScore: number; // 0-100
  flags: RiskFlag[];
  missingPriceCount: number;
  unclassifiedTxCount: number;
  transferAmbiguityCount: number;
}

export type AiSponsor = "nemotron" | "claude" | "august" | "truemarkets";

export interface AiInsight {
  sponsor: AiSponsor;
  timestamp: string;
  coveragePercent?: number;
  inputsUsed: string[];
  summaryBullets: string[];
  details?: string;
  error?: string;
}

// Wallet ingest API response (from backend POST /ingest)
export interface IngestToken {
  chainId: string;
  tokenAddress: string;
  balance: number;
  name?: string;
  symbol?: string;
  priceCurrentUSD: number;
  valueCurrentUSD: number;
}

export interface IngestTransaction {
  txHash: string;
  timestamp: number;
  assetIn?: string;
  assetInAddress?: string;
  assetInSymbol?: string;
  assetInTokenName?: string;
  amountIn?: number;
  assetOut?: string;
  assetOutAddress?: string;
  assetOutSymbol?: string;
  assetOutTokenName?: string;
  amountOut?: number;
  chain: string;
  txType: "buy" | "sell" | "swap" | "transfer";
  assetInUSD?: number;
  assetOutUSD?: number;
}

export interface IngestResponse {
  accountDetails: {
    address?: string;
    walletAddress?: string;
    tokens: IngestToken[];
    totalCurrentUSD: number;
  };
  transactions: IngestTransaction[];
}

/** Simulate API: monthly schedule row from backend */
export interface SimulateScheduleRow {
  month: number;
  soldUSD: number;
  remainingUSD: number;
}

/** Simulate API: scenarioResult from POST /simulate */
export interface SimulateScenarioResult {
  scenario: string;
  months?: number;
  tokens?: string[];
  finalPortfolioValueUSD?: number;
  portfolioValueUSD?: number;
  deltaFromCurrent?: number;
  schedule?: SimulateScheduleRow[];
  portfolio?: { months: number; expectedValueUSD: number }[];
}

/** Simulate API: aiInsights from POST /simulate */
export interface SimulateAiInsights {
  risk_summary?: string;
  behavioral_insights?: string;
  exposure_analysis?: string;
  actionable_insights?: string[];
  raw?: string;
}

export interface SimulateApiResponse {
  scenarioResult: SimulateScenarioResult;
  aiInsights: SimulateAiInsights;
}

// Upload / ingest
export interface FileMeta {
  name: string;
  size: number;
  type: string;
  source: "binance" | "phantom" | "jupiter" | "unknown";
}

export interface SchemaMapping {
  timestamp: string;
  assetIn: string;
  assetOut: string;
  amountIn: string;
  amountOut: string;
  fee: string;
  txType: string;
  [key: string]: string;
}

export interface ValidationIssue {
  type: "error" | "warning";
  code: string;
  message: string;
  rowIndex?: number;
  column?: string;
}

export interface IngestState {
  step: "upload" | "map" | "validate" | "import";
  files: FileMeta[];
  mapping?: SchemaMapping;
  previewRows: Transaction[];
  issues: ValidationIssue[];
  progress: { parse: number; normalize: number; enrich: number };
  coveragePricedPercent: number;
  coverageMissingPercent: number;
}

// App shell
export type AppStatus = "ready" | "processing" | "needs_review";

export interface ExplainabilityContext {
  inputsUsed?: string[];
  assumptions?: string[];
  coveragePercent?: number;
  timestamp?: string;
  title?: string;
  aiInsight?: AiInsight | null;
}
