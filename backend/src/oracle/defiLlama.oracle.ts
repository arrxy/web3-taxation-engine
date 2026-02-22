import axios from 'axios';
import { Injectable } from '@nestjs/common';

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

/** DefiLlama has no price for 0x0; use wrapped native token for same price. */
const NATIVE_TO_WRAPPED: Record<string, string> = {
  ethereum: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',   // WETH
  polygon: '0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270',  // WMATIC
  arbitrum: '0x82aF49447D8a07e3bd95BD0d56f35241523fBab1',  // WETH
  optimism: '0x4200000000000000000000000000000000000006',  // WETH
  base: '0x4200000000000000000000000000000000000006',      // WETH
};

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

  /** Use wrapped native address for price lookup when asset is 0x0. */
  private priceLookupAddress(chain: string, address: string): string {
    if (!address || address.toLowerCase() !== ZERO_ADDRESS) return address;
    const mappedChain = this.chainMap[chain];
    return (mappedChain && NATIVE_TO_WRAPPED[mappedChain]) ? NATIVE_TO_WRAPPED[mappedChain] : address;
  }

  /** Parse cache key to get timestampSec, chain, address (address may contain '-'). */
  private parseKey(key: string): { timestampSec: string; chain: string; address: string } | null {
    const i = key.indexOf('-');
    const j = key.indexOf('-', i + 1);
    if (i === -1 || j === -1) return null;
    return {
      timestampSec: key.slice(0, i),
      chain: key.slice(i + 1, j),
      address: key.slice(j + 1),
    };
  }

  async fetchPricesForTxs(transactions: any[]): Promise<void> {
    console.log(`Fetching prices for ${transactions.length} transactions`);
    const uniqueRequests = new Set<string>();

    for (const tx of transactions) {

      const timestampSec = Math.floor(tx.timestamp / 1000);
      const chain = this.chainMap[tx.chain];

      if (!chain) continue;

      const assets = [tx.assetInAddress, tx.assetOutAddress].filter(Boolean);

      for (const address of assets) {
        const lookupAddr = this.priceLookupAddress(tx.chain, address);
        const key = `${timestampSec}-${chain}-${lookupAddr.toLowerCase()}`;
        uniqueRequests.add(key);
      }
    }

    const BATCH_SIZE = 5;
    const keysArray = Array.from(uniqueRequests);

    for (let i = 0; i < keysArray.length; i += BATCH_SIZE) {

      const batch = keysArray.slice(i, i + BATCH_SIZE);

      await Promise.all(
        batch.map(async (key) => {

          if (this.cache[key] !== undefined) return;

          const parsed = this.parseKey(key);
          if (!parsed) {
            this.cache[key] = 0;
            return;
          }
          const { timestampSec, chain, address } = parsed;

          try {
            const url = `https://coins.llama.fi/prices/historical/${timestampSec}/${chain}:${address}`;
            const res = await axios.get(url, {
              timeout: 10000,
              validateStatus: () => true,
            });

            const coins = res.data?.coins;
            const price =
              coins && typeof coins === 'object'
                ? (Object.values(coins)[0] as any)?.price
                : undefined;
            this.cache[key] =
              typeof price === 'number' && price > 0 ? price : 0;
          } catch (err: any) {
            this.cache[key] = 0;
          }
        })
      );

      if (i + BATCH_SIZE < keysArray.length) {
        await new Promise((r) => setTimeout(r, 400));
      }
    }

    // Fallback: for any (chain, address) that still have 0, use current price
    const missingKeys = keysArray.filter((k) => this.cache[k] === 0);
    if (missingKeys.length > 0) {
      const chainAddressSet = new Set<string>();
      for (const key of missingKeys) {
        const p = this.parseKey(key);
        if (p) chainAddressSet.add(`${p.chain}:${p.address}`);
      }
      const toFetch = Array.from(chainAddressSet).map((s) => {
        const [chain, ...addrParts] = s.split(':');
        return { chain, address: addrParts.join(':') };
      });
      try {
        const query = toFetch.map((k) => `${k.chain}:${k.address}`).join(',');
        const res = await axios.get(
          `https://coins.llama.fi/prices/current/${query}`,
          { timeout: 15000, validateStatus: () => true }
        );
        const coins = res.data?.coins;
        if (coins && typeof coins === 'object') {
          for (const key of missingKeys) {
            const p = this.parseKey(key);
            if (!p) continue;
            const coinKey = `${p.chain}:${p.address}`;
            const coin = (coins as Record<string, { price?: number }>)[coinKey];
            const price = coin?.price;
            if (typeof price === 'number' && price > 0) {
              this.cache[key] = price;
            }
          }
        }
      } catch (_) {
        // ignore
      }
    }

    console.log(`Price fetch complete. Cache size: ${Object.keys(this.cache).length}`);
  }

  getPrice(chain: string, address: string, timestamp: number): number {

    const timestampSec = Math.floor(timestamp / 1000);
    const mappedChain = this.chainMap[chain];

    if (!mappedChain) return 0;

    const lookupAddr = this.priceLookupAddress(chain, address);
    const key = `${timestampSec}-${mappedChain}-${lookupAddr.toLowerCase()}`;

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