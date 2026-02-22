import axios from "axios";

const NEMOTRON_BASE_URL = "https://integrate.api.nvidia.com/v1";
const NEMOTRON_MODEL = "nvidia/nvidia-nemotron-nano-9b-v2";

/**
 * Build data-driven insights from portfolio + scenario when API is unavailable.
 * Used when NEMOTRON_API_KEY is missing or the API call fails.
 */
export function buildFallbackInsights(summary: any): {
  risk_summary: string;
  behavioral_insights: string;
  exposure_analysis: string;
  actionable_insights: string[];
} {
  const portfolio = summary?.portfolio_summary ?? {};
  const scenario = summary?.scenario ?? {};
  const behavior = summary?.behavior_summary ?? {};
  const selected = summary?.selected_assets_for_scenario ?? [];

  const totalUsd = portfolio.total_value_usd ?? 0;
  const unrealizedUsd = portfolio.unrealized_gains_usd ?? 0;
  const taxYtd = portfolio.estimated_tax_ytd_usd ?? 0;
  const assets = Array.isArray(portfolio.assets) ? portfolio.assets : [];
  const topAssets = assets
    .slice()
    .sort((a: any, b: any) => (b.valueUSD ?? 0) - (a.valueUSD ?? 0))
    .slice(0, 5);
  const schedule = scenario.schedule ?? [];
  const months = scenario.months ?? schedule.length ?? 12;
  const finalRemaining = schedule.length > 0 ? schedule[schedule.length - 1]?.remainingUSD : scenario.finalPortfolioValueUSD;
  const totalSold = schedule.reduce((s: number, r: any) => s + (r.soldUSD ?? 0), 0);

  const riskParts: string[] = [];
  if (totalUsd > 0) riskParts.push(`Portfolio value $${formatNum(totalUsd)}.`);
  if (unrealizedUsd > 0) riskParts.push(`Unrealized gains $${formatNum(unrealizedUsd)}.`);
  if (taxYtd > 0) riskParts.push(`Estimated tax YTD $${formatNum(taxYtd)}.`);
  if (months > 0 && finalRemaining != null) {
    riskParts.push(`Selling over ${months} months leaves ~$${formatNum(finalRemaining)} remaining.`);
  }
  const risk_summary =
    riskParts.length > 0
      ? riskParts.join(" ")
      : "Run a scenario with a connected wallet to see risk and tax context.";

  const totalTrades = (behavior.total_trades ?? 0) + (behavior.buys ?? 0) + (behavior.sells ?? 0) + (behavior.swaps ?? 0);
  const behavioral_insights =
    totalTrades > 0
      ? `Activity: ${behavior.total_trades ?? 0} trades (${behavior.buys ?? 0} buys, ${behavior.sells ?? 0} sells, ${behavior.swaps ?? 0} swaps). Spreading sales across quarters can help manage tax burden.`
      : "No prior trading activity in this wallet. Consider holding assets >12 months for long-term capital gains rates.";

  const exposureParts = topAssets
    .filter((a: any) => (a.valueUSD ?? 0) > 0)
    .map((a: any) => `${a.symbol} $${formatNum(a.valueUSD)}`);
  const exposure_analysis =
    exposureParts.length > 0
      ? `Top exposure: ${exposureParts.join(", ")}. ${assets.length > 2 ? "Consider rebalancing if overly concentrated." : ""}`
      : "Add a wallet and run a scenario to see exposure.";

  const actionable_insights: string[] = [];
  if (totalSold > 0 && finalRemaining != null) {
    actionable_insights.push("Review cost basis before year-end to optimize tax.");
  }
  actionable_insights.push("Hold assets over 12 months where possible for lower long-term rates.");
  actionable_insights.push("Spread sales across quarters to smooth tax and bracket impact.");
  if (selected.length > 0) {
    actionable_insights.push(`Scenario targets: ${selected.join(", ")}.`);
  }

  return { risk_summary, behavioral_insights, exposure_analysis, actionable_insights };
}

function formatNum(n: number): string {
  if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(2) + "k";
  return Math.round(n * 100) / 100 + "";
}

export async function fetchAIInsights(summary: any) {
  const apiKey = process.env.NEMOTRON_API_KEY?.trim();
  if (apiKey === undefined || apiKey === null || apiKey === "") {
    return buildFallbackInsights(summary);
  }

  try {
    const prompt = buildPrompt(summary);
    const res = await axios.post(
      `${NEMOTRON_BASE_URL}/chat/completions`,
      {
        model: NEMOTRON_MODEL,
        messages: [
          {
            role: "system",
            content: "You are an AI portfolio intelligence assistant. Respond only with valid JSON."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.2,
        max_tokens: 1000
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        timeout: 15000
      }
    );
    return parseNemotronResponse(res.data);
  } catch {
    return buildFallbackInsights(summary);
  }
}

function buildPrompt(summary: any) {
  return `
Analyze the following crypto portfolio and scenario result.

Use the full context when provided: unrealized gains per asset, cost basis, acquisition dates (for holding period), estimated tax YTD, realized gains YTD, and which assets are selected for the scenario. Give specific, actionable advice (e.g. holding for long-term rates, rebalancing high-gain exposure, tax-loss harvesting where relevant, reviewing cost basis before year-end). Consider holding periods: assets held over 12 months may qualify for lower long-term capital gains rates.

Return JSON ONLY with this format:
{
  "risk_summary": string,
  "behavioral_insights": string,
  "exposure_analysis": string,
  "actionable_insights": string[]
}

Rules:
- No financial advice; no token recommendations
- Clear, concise language
- Base risk_summary, exposure_analysis, and actionable_insights on the actual portfolio data (gains, tax estimates, selected assets)

Input:
${JSON.stringify(summary, null, 2)}
`;
}

function parseNemotronResponse(data: any) {
  const msg = data?.choices?.[0]?.message;
  let text = (msg?.content || msg?.reasoning_content || "").trim();

  // Strip markdown code block if present so we can parse the JSON inside
  const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) {
    text = codeBlockMatch[1].trim();
  }

  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return { raw: text };
}