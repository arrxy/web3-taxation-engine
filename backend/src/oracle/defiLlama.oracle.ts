import axios from 'axios';
import { Injectable } from '@nestjs/common';

@Injectable()
export class DefiLlamaOracle {

  private cache: Record<string, number> = {};

  private chainMap: Record<string, string> = {
    ethereum: 'ethereum',
    polygon: 'polygon',
    arbitrum: 'arbitrum',
    optimism: 'optimism',
    base: 'base',
    solana: 'solana',
  };

  async fetchPricesForTxs(transactions: any[]): Promise<void> {
    console.log(`Fetching prices for ${transactions.length} transactions`);
    const uniqueRequests = new Set<string>();

    for (const tx of transactions) {

      const timestampSec = Math.floor(tx.timestamp / 1000);
      const chain = this.chainMap[tx.chain];

      if (!chain) continue;

      const assets = [tx.assetInAddress, tx.assetOutAddress].filter(Boolean);

      for (const address of assets) {
        const key = `${timestampSec}-${chain}-${address.toLowerCase()}`;
        uniqueRequests.add(key);
      }
    }

    const BATCH_SIZE = 15;
    const keysArray = Array.from(uniqueRequests);

    for (let i = 0; i < keysArray.length; i += BATCH_SIZE) {

      const batch = keysArray.slice(i, i + BATCH_SIZE);

      await Promise.all(
        batch.map(async (key) => {

          if (this.cache[key] !== undefined) return;

          const [timestampSec, chain, address] = key.split('-');

          try {
            const url = `https://coins.llama.fi/prices/historical/${timestampSec}/${chain}:${address}`;
            // console.log(`Fetching: ${url}`);

            const res = await axios.get<{
              coins: Record<string, {
                price: number;
                timestamp: number;
                confidence: number;
              }>
            }>(url);

            const coinData = Object.values(res.data.coins)[0];
            this.cache[key] = coinData?.price ?? 0;

          } catch (err: any) {
            console.log(
              `Llama failed for ${chain}:${address} @ ${timestampSec}`,
              err?.response?.status
            );
            this.cache[key] = 0;
          }
        })
      );
    }

    console.log(`Price fetch complete. Cache size: ${Object.keys(this.cache).length}`);
  }

  getPrice(chain: string, address: string, timestamp: number): number {

    const timestampSec = Math.floor(timestamp / 1000);
    const mappedChain = this.chainMap[chain];

    if (!mappedChain) return 0;

    const key = `${timestampSec}-${mappedChain}-${address.toLowerCase()}`;

    return this.cache[key] ?? 0;
  }

  async fetchCurrentPrices(keys: { chain: string; address: string }[]) {
    const query = keys
      .map(k => `${k.chain}:${k.address}`)
      .join(',');
  
    const url = `https://coins.llama.fi/prices/current/${query}`;
    const res = await axios.get(url);
  
    return res.data.coins;
  }
}