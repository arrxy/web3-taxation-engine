/**
 * Verify portfolio and tax results for a wallet.
 * Run from repo root: BACKEND_URL=http://127.0.0.1:3000 npx tsx frontend/scripts/verify-wallet.ts 0xddB8EB29404A4f00B677C96D9a2Ac0fAeC6DF6C5
 * Or from frontend: npx tsx scripts/verify-wallet.ts 0xddB8... [backendUrl]
 */
import { ingestToPortfolioSnapshot, ingestToTransactions } from "../src/api/client";

const BACKEND_URL = process.env.BACKEND_URL ?? process.argv[3] ?? "http://127.0.0.1:3000";
const ADDRESS = process.argv[2] ?? "0xddB8EB29404A4f00B677C96D9a2Ac0fAeC6DF6C5";

async function main() {
  console.log("Fetching ingest for", ADDRESS, "from", BACKEND_URL, "\n");
  const res = await fetch(`${BACKEND_URL.replace(/\/$/, "")}/ingest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ address: ADDRESS }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Ingest failed: ${res.status} ${text.slice(0, 300)}`);
  }
  const data = await res.json();

  const txns = data.transactions ?? [];
  const tokens = data.accountDetails?.tokens ?? [];
  console.log("Raw ingest: tokens =", tokens.length, ", transactions =", txns.length);
  if (txns.length > 0) {
    const first = txns[0];
    console.log("Sample tx: txType =", first.txType, ", assetIn =", first.assetIn, ", amountIn =", first.amountIn, ", assetOut =", first.assetOut, ", amountOut =", first.amountOut);
    const currentYear = new Date().getFullYear();
    const inYear = txns.filter((t: any) => {
      const ts = t.timestamp < 1e12 ? t.timestamp * 1000 : t.timestamp;
      return new Date(ts).getFullYear() === currentYear;
    });
    const byType: Record<string, number> = {};
    inYear.forEach((t: any) => { byType[t.txType] = (byType[t.txType] ?? 0) + 1; });
    console.log("Transactions in current year:", inYear.length, "by type:", byType, "\n");
  }

  const snapshot = ingestToPortfolioSnapshot(data);
  const transactions = ingestToTransactions(data);

  // 1) Portfolio value = sum of holding values
  const sumHoldingValues = snapshot.holdings.reduce((s, h) => s + h.amount * (h.currentPriceUsd ?? 0), 0);
  const portfolioValueOk = Math.abs(snapshot.totalValueUsd - sumHoldingValues) < 0.02;
  console.log("--- Portfolio ---");
  console.log("Portfolio value (snapshot):", snapshot.totalValueUsd);
  console.log("Sum of (amount × currentPriceUsd) over holdings:", sumHoldingValues.toFixed(2));
  console.log("Consistent:", portfolioValueOk ? "yes" : "NO");

  // 2) Unrealized gains = sum(value - costBasis)
  const sumUnrealized = snapshot.holdings.reduce((s, h) => s + h.unrealizedGainUsd, 0);
  const unrealizedOk = Math.abs(snapshot.unrealizedGainsUsd - sumUnrealized) < 0.02;
  console.log("\n--- Unrealized gains ---");
  console.log("Snapshot unrealizedGainsUsd:", snapshot.unrealizedGainsUsd);
  console.log("Sum of holding unrealizedGainUsd:", sumUnrealized.toFixed(2));
  console.log("Consistent:", unrealizedOk ? "yes" : "NO");

  // 3) Holders table
  console.log("\n--- Holdings ---");
  snapshot.holdings.forEach((h) => {
    const value = h.amount * (h.currentPriceUsd ?? 0);
    console.log(`  ${h.asset}: amount=${h.amount}, costBasis=${h.costBasisUsd.toFixed(2)}, value=${value.toFixed(2)}, unrealizedGain=${h.unrealizedGainUsd.toFixed(2)}`);
  });

  // 4) Realized gains YTD and Est. tax (YTD)
  console.log("\n--- YTD ---");
  console.log("Realized gains YTD (weighted-avg):", snapshot.realizedGainsYtdUsd);
  console.log("Est. tax (YTD) from tax engine:", snapshot.estimatedTaxIfSellNowUsd);

  // 5) Transaction timeline count
  console.log("\n--- Transactions (frontend) ---");
  console.log("Count:", transactions.length);
  const ytdTxns = transactions.filter((t) => new Date(t.timestamp).getFullYear() === new Date().getFullYear());
  console.log("In current year:", ytdTxns.length);

  // 6) Why tax might be 0: only disposals (sell/swap) create realized gains; buys do not
  console.log("\n--- Tax (YTD) note ---");
  console.log("Est. tax is based on FIFO realized gains from sells/swaps in the current year only.");
  console.log("If all current-year txs are buys, or disposals have no gain, tax will be 0.");

  console.log("\n--- Verification summary ---");
  console.log(portfolioValueOk && unrealizedOk ? "Portfolio and unrealized math: OK" : "Check portfolio/unrealized consistency above.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
