import { normalizeTokens } from "../../recommendation-engine/tokenNormalizer";
import { analyzeTransactions } from "../../recommendation-engine/transactionAnalyzer";
import { fetchMarketSnapshot } from "../../recommendation-engine/trueMarkets";
import { simulateSellAll } from "../../recommendation-engine/simulation/sellAll";
import { simulateSellX } from "../../recommendation-engine/simulation/sellXPercent";
import { simulateHoldLonger } from "../../recommendation-engine/simulation/holdLonger";
import { simulateSellOverTime } from "../../recommendation-engine/simulation/selectedSelling";
import { filterSelectedTokens } from "../../recommendation-engine/utils/filterSelectedTokens";
import { buildAISummary } from "../../recommendation-engine/ai/aiSummaryBuilder";
import { fetchAIInsights } from "../../recommendation-engine/nemotron";

export async function POST(req: Request) {
  const {
    wallet,
    scenario,
    percent,
    selectedAssets,
    months
  } = await req.json();

  const tokens = normalizeTokens(wallet.accountDetails.tokens);
  const behavior = analyzeTransactions(wallet.transactions);

  let result;
  console.log("scenario: ", scenario)

  if (scenario === "sell_all") {
    result = simulateSellAll(tokens);
  }

  if (scenario === "sell_x") {
    result = simulateSellX(tokens, percent);
  }

  if (scenario === "hold_longer") {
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
  const aiInsights = await fetchAIInsights(aiSummary);

  return Response.json({
    scenarioResult: result,
    aiInsights
  });
}