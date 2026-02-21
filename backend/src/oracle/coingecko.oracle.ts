import axios from 'axios';
import { Injectable } from '@nestjs/common';
import { TOKEN_REGISTRY } from '../common/token-registry';

@Injectable()
export class BatchPriceOracle {

  private cache: Record<string, number> = {};

  async fetchPricesForTxs(transactions: any[]): Promise<void> {

    const keys = new Set<string>();

    // Collect both assetIn and assetOut
    for (const tx of transactions) {
      const date = new Date(tx.timestamp).toISOString().split('T')[0];

      const assets = [tx.assetIn, tx.assetOut].filter(Boolean);

      for (const asset of assets) {
        const symbol = this.normalizeAsset(asset);
        if (!symbol) continue;

        keys.add(`${symbol}-${date}`);
      }
    }

    for (const key of keys) {

      if (this.cache[key] !== undefined) continue;

      const [symbol, date] = key.split('-');
      const tokenMeta = TOKEN_REGISTRY[symbol];

      if (!tokenMeta) {
        console.log(`Unsupported token: ${symbol}`);
        this.cache[key] = 0;
        continue;
      }

      const formattedDate = date.split('-').reverse().join('-');
      const API_KEY = process.env.COINGECKO_API_KEY;

      try {
        const res = await axios.get(
          `https://api.coingecko.com/api/v3/coins/${tokenMeta.id}/history`,
          {
            params: { date: formattedDate },
            headers: {
              'x-cg-demo-api-key': API_KEY,
            },
          }
        );

        this.cache[key] =
          res.data.market_data?.current_price?.usd ?? 0;

      } catch (err: any) {
        console.log(`Price fetch failed for ${symbol} ${date}:`, err?.response?.status);
        this.cache[key] = 0;
      }
    }
  }

  getPrice(asset: string, timestamp: number): number {
    const date = new Date(timestamp).toISOString().split('T')[0];
    const symbol = this.normalizeAsset(asset);
    if (!symbol) return 0;

    return this.cache[`${symbol}-${date}`] ?? 0;
  }

  // Normalize address → symbol
  private normalizeAsset(asset: string): string | null {
    if (!asset) return null;

    const trimmed = asset.trim();

    // If it's already short (likely symbol)
    if (trimmed.length <= 10) {
      return trimmed.toUpperCase();
    }

    // Handle known wrapped SOL mint
    if (trimmed === 'So11111111111111111111111111111111111111112') {
      return 'SOL';
    }

    // TODO: Add more address mappings here
    return null; // Skip unknown addresses for now
  }
}