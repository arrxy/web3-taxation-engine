import { normalizeTokens } from "../../recommendation-engine/tokenNormalizer";
import { analyzeTransactions } from "../../recommendation-engine/transactionAnalyzer";
// import { fetchMarketSnapshot } from "../../recommendation-engine/trueMarkets";
import { simulateSellAll } from "../../recommendation-engine/simulation/sellAll";
import { simulateSellX } from "../../recommendation-engine/simulation/sellXPercent";
import { simulateHoldLonger } from "../../recommendation-engine/simulation/holdLonger";
import { buildAISummary } from "../../recommendation-engine/ai/aiSummaryBuilder";
import { fetchAIInsights } from "../../recommendation-engine/nemotron";

export async function POST(req: Request) {
  const { wallet, scenario, percent } = await req.json();

  const tokens = normalizeTokens(wallet.accountDetails.tokens);
  const behavior = analyzeTransactions(wallet.transactions);

  let result;

  if (scenario === "sell_all") {
    result = simulateSellAll(tokens);
  }

  if (scenario === "sell_x") {
    result = simulateSellX(tokens, percent);
  }

  if (scenario === "hold_longer") {
    // market optional if TM is flaky
    result = simulateHoldLonger(tokens, null);
  }

  const aiSummary = buildAISummary(behavior, result);
  const aiInsights = await fetchAIInsights(aiSummary);

  return Response.json({
    scenarioResult: result,
    aiInsights
  });
}