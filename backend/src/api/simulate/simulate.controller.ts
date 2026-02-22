import { Body, Controller, Post } from "@nestjs/common";
import { normalizeTokens } from "../../recommendation-engine/tokenNormalizer";
import { analyzeTransactions } from "../../recommendation-engine/transactionAnalyzer";
import { simulateSellAll } from "../../recommendation-engine/simulation/sellAll";
import { simulateSellX } from "../../recommendation-engine/simulation/sellXPercent";
import { simulateHoldLonger } from "../../recommendation-engine/simulation/holdLonger";
import { buildAISummary } from "../../recommendation-engine/ai/aiSummaryBuilder";
import { fetchAIInsights } from "../../recommendation-engine/nemotron";
import { fetchMarketSnapshot } from "../../recommendation-engine/trueMarkets";
import { simulateSellOverTime } from "../../recommendation-engine/simulation/selectedSelling";
import { filterSelectedTokens } from "../../recommendation-engine/utils/filterSelectedTokens";

@Controller("simulate")
export class SimulateController {
  @Post()
  async simulate(@Body() body: any): Promise<any> {
    const { wallet, scenario, percent, selectedAssets, months } = body;

    const tokens = normalizeTokens(wallet.accountDetails.tokens);
    const behavior = analyzeTransactions(wallet.transactions);

    let result: any;

    if (scenario === "sell_all") {
      result = simulateSellAll(tokens);
    }

    if (scenario === "sell_x") {
      result = simulateSellX(tokens, percent);
    }

    if (scenario === "hold_longer") {
        // ✅ THIS is where CoinGecko data comes from
        const coinGeckoData = await fetchMarketSnapshot(
          tokens.map(t => t.symbol)
        );
    
        result = simulateHoldLonger(tokens, {
          tokens: coinGeckoData
        });
      }
    
    if (scenario === "sell_over_time") {
  const selectedTokens = filterSelectedTokens(
    tokens,
    selectedAssets
  );

  result = simulateSellOverTime(
    selectedTokens,
    months
  );
}

    const aiSummary = buildAISummary(behavior, result, tokens);
    const aiInsights = await 
    fetchAIInsights(aiSummary);

    return {
      scenarioResult: result,
      aiInsights
    };
  }
}