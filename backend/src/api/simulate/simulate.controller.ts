import { Body, Controller, Post } from "@nestjs/common";
import { normalizeTokens } from "../../recommendation-engine/tokenNormalizer";
import { analyzeTransactions } from "../../recommendation-engine/transactionAnalyzer";
import { simulateSellAll } from "../../recommendation-engine/simulation/sellAll";
import { simulateSellX } from "../../recommendation-engine/simulation/sellXPercent";
import { simulateHoldLonger } from "../../recommendation-engine/simulation/holdLonger";
import { buildAISummary } from "../../recommendation-engine/ai/aiSummaryBuilder";
import { buildSimulationCompliancePrompt, buildSimulationComplianceFallback } from "../../recommendation-engine/ai/buildSimulationCompliancePrompt";
import { fetchClaudeComplianceInsights } from "../../compliance/ai/claudeClient";
import { fetchAIInsights, buildFallbackInsights } from "../../recommendation-engine/nemotron";
import { fetchMarketSnapshot } from "../../recommendation-engine/trueMarkets";
import { simulateSellOverTime } from "../../recommendation-engine/simulation/selectedSelling";
import { filterSelectedTokens } from "../../recommendation-engine/utils/filterSelectedTokens";

@Controller("simulate")
export class SimulateController {
  @Post()
  async simulate(@Body() body: any): Promise<any> {
    const { wallet, scenario, percent, selectedAssets, months, portfolioSummary, selectedAssetSymbols } = body;
    const scenarioType = scenario ?? "sell_over_time";

    const tokens = normalizeTokens(wallet.accountDetails.tokens);
    const selectedTokens =
      Array.isArray(selectedAssets) && selectedAssets.length > 0
        ? filterSelectedTokens(tokens, selectedAssets)
        : tokens;
    const monthsNum = typeof months === "number" && months >= 1 && months <= 12 ? months : 12;
    const behavior = analyzeTransactions(wallet.transactions);

    let result: any;

    if (scenarioType === "sell_all") {
      result = simulateSellAll(selectedTokens);
    }

    if (scenarioType === "sell_x") {
      result = simulateSellX(selectedTokens, percent);
    }

    if (scenarioType === "hold_longer") {
        // ✅ THIS is where CoinGecko data comes from
        const coinGeckoData = await fetchMarketSnapshot(
          selectedTokens.map(t => t.symbol)
        );
    
        const fullProjection = simulateHoldLonger(selectedTokens, {
          tokens: coinGeckoData
        });
        const maxMonths = monthsNum;
        const quarterPoints = Math.max(1, Math.ceil(maxMonths / 3));
        result = {
          ...fullProjection,
          portfolio: (fullProjection.portfolio ?? []).filter((row: any) => row.months <= maxMonths).slice(0, quarterPoints),
          tokens: (fullProjection.tokens ?? []).map((t: any) => ({
            ...t,
            projections: (t.projections ?? []).filter((p: any) => p.months <= maxMonths).slice(0, quarterPoints),
          })),
        };
      }
    
    if (scenarioType === "sell_over_time") {
      result = simulateSellOverTime(selectedTokens, monthsNum);
    }

    const aiSummary = buildAISummary(behavior, result, selectedTokens, portfolioSummary, selectedAssetSymbols);
    let aiInsights: any;
    try {
      aiInsights = await fetchAIInsights(aiSummary);
    } catch {
      aiInsights = buildFallbackInsights(aiSummary);
    }
    if (!aiInsights || typeof aiInsights !== "object") {
      aiInsights = buildFallbackInsights(aiSummary);
    }

    const complianceContext = {
      scenarioType,
      months: monthsNum,
      portfolioSummary,
      selectedAssetSymbols: selectedAssetSymbols ?? result?.tokens ?? [],
    };
    let simulationComplianceInsights: { complianceBullets: string[] } = buildSimulationComplianceFallback(result, complianceContext);

    try {
      const compliancePrompt = buildSimulationCompliancePrompt(result, complianceContext);
      const complianceText = await fetchClaudeComplianceInsights(compliancePrompt);
      const trimmed = (complianceText ?? "").trim();
      if (trimmed.startsWith("{")) {
        const parsed = JSON.parse(trimmed) as { complianceBullets?: string[] };
        if (Array.isArray(parsed?.complianceBullets) && parsed.complianceBullets.length > 0) {
          simulationComplianceInsights = { complianceBullets: parsed.complianceBullets };
        }
      } else if (trimmed) {
        simulationComplianceInsights = { complianceBullets: [trimmed.slice(0, 500)] };
      }
    } catch {
      // Use fallback already set above
    }

    return {
      scenarioResult: result,
      aiInsights,
      simulationComplianceInsights,
    };
  }
}
