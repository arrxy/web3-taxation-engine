/**
 * Builds a prompt for Claude to return compliance-specific insights
 * based on the current simulation (scenario result + portfolio context).
 */

export function buildSimulationCompliancePrompt(
  scenarioResult: any,
  context: {
    scenarioType?: string;
    months?: number;
    portfolioSummary?: any;
    selectedAssetSymbols?: string[];
  }
): string {
  const scenarioType = context.scenarioType ?? "sell_over_time";
  const months = context.months ?? 12;
  const schedule = scenarioResult?.schedule ?? [];
  const tokensInScenario = scenarioResult?.tokens ?? [];
  const finalValue = scenarioResult?.finalPortfolioValueUSD ?? scenarioResult?.portfolioValueUSD;
  const totalSold =
    schedule.length > 0
      ? schedule.reduce((s: number, r: any) => s + (r.soldUSD ?? 0), 0)
      : scenarioResult?.portfolioValueUSD ?? 0;

  const portfolioSummary = context.portfolioSummary ?? {};
  const selectedAssets = context.selectedAssetSymbols ?? tokensInScenario;

  return `You are a U.S. crypto tax and compliance specialist. Based on the following SELL/DISPOSAL SIMULATION, provide brief compliance-specific guidance for reporting and record-keeping. Focus only on what matters for IRS and audit readiness.

Simulation summary:
- Scenario type: ${scenarioType}
- Horizon: ${months} months
- Assets in scenario: ${Array.isArray(selectedAssets) ? selectedAssets.join(", ") : "all"}
- Total gross proceeds from scenario (USD): ${typeof totalSold === "number" ? totalSold.toFixed(2) : totalSold}
- Remaining portfolio value after scenario (USD): ${typeof finalValue === "number" ? finalValue.toFixed(2) : finalValue ?? "N/A"}
- Monthly schedule (if applicable): ${schedule.length > 0 ? JSON.stringify(schedule.slice(0, 12)) : "one-time or N/A"}

Portfolio/tax context (if available):
${JSON.stringify({
  totalValueUsd: portfolioSummary.totalValueUsd,
  unrealizedGainsUsd: portfolioSummary.unrealizedGainsUsd,
  realizedGainsYtdUsd: portfolioSummary.realizedGainsYtdUsd,
  estimatedTaxYtdUsd: portfolioSummary.estimatedTaxYtdUsd,
  holdingsCount: portfolioSummary.holdings?.length ?? 0,
}, null, 2)}

Respond with a JSON object only, no markdown or extra text:
{
  "complianceBullets": [
    "Short compliance point 1 (e.g. Form 8949 / Schedule D reporting for disposals).",
    "Short compliance point 2 (e.g. retain records for cost basis and sale dates).",
    "Up to 5 concise bullets total."
  ]
}

Requirements:
- complianceBullets: array of 3 to 5 short strings (one line each).
- Focus on: Form 8949/Schedule D, record substantiation, timing of disposals, wash-sale considerations if relevant, and audit trail for proceeds/cost basis.
- Professional, neutral, U.S. tax/compliance language. No generic investment advice.
- Base bullets only on the simulation and context above.`;
}

/**
 * Build simulation-specific compliance bullets when Claude is unavailable.
 * Ensures the Simulate Compliance tab always shows scenario-relevant content.
 */
export function buildSimulationComplianceFallback(
  scenarioResult: any,
  context: { scenarioType?: string; months?: number; selectedAssetSymbols?: string[] }
): { complianceBullets: string[] } {
  const scenarioType = context.scenarioType ?? "sell_over_time";
  const months = context.months ?? 12;
  const schedule = scenarioResult?.schedule ?? [];
  const tokensInScenario = scenarioResult?.tokens ?? [];
  const totalSold =
    schedule.length > 0
      ? schedule.reduce((s: number, r: any) => s + (r.soldUSD ?? 0), 0)
      : scenarioResult?.portfolioValueUSD ?? 0;
  const assets = context.selectedAssetSymbols ?? tokensInScenario;
  const assetList = Array.isArray(assets) ? assets.join(", ") : "selected assets";

  const bullets: string[] = [
    "Report all disposals from this scenario on Form 8949 and Schedule D for the tax year(s) in which sales occur.",
    "Retain records of cost basis, sale date, and gross proceeds for each disposal to substantiate gains or losses.",
  ];

  if (schedule.length > 1) {
    bullets.push(
      `Sales are spread over ${months} months (${schedule.length} periods). Allocate each disposal to the correct tax year for filing.`
    );
  } else if (totalSold > 0) {
    bullets.push("One-time or lump-sum disposal: ensure the sale date and settlement details are documented for audit trail.");
  }

  if (assetList && assetList !== "all") {
    bullets.push(`Assets in this scenario: ${assetList}. Apply the same record-keeping and reporting to each.`);
  }

  bullets.push("Hold positions >12 months where possible to qualify for long-term capital gains rates and reduce tax burden.");

  return { complianceBullets: bullets };
}
