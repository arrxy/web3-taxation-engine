import { Injectable, BadRequestException } from '@nestjs/common';
import { EvmAdapter } from './adaptors/evm.adapter';
import { SolanaAdapter } from './adaptors/solana.adapter';
import { UnifiedTransaction, SupportedChain } from '../common/interfaces/unified-transaction.interface';
import type { PriceOracle } from '../oracle/oracle.interface';
import { PRICE_ORACLE } from '../oracle/oracle.constants';
import { Inject } from '@nestjs/common';
export type ChainFamily = 'evm' | 'solana';
import axios from 'axios';

export function detectChainFamily(address: string): ChainFamily {
  const trimmed = address.trim();

  // EVM check
  const evmRegex = /^0x[a-fA-F0-9]{40}$/;
  if (evmRegex.test(trimmed)) {
    return 'evm';
  }

  // Solana check (Base58)
  const solanaRegex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  if (solanaRegex.test(trimmed)) {
    return 'solana';
  }

  throw new BadRequestException('Invalid or unsupported wallet address format');
}
@Injectable()
export class IngestionService {

constructor(
  @Inject(PRICE_ORACLE)
  private readonly priceOracle: PriceOracle,
) {
    console.log("Oracle instance:", this.priceOracle?.constructor?.name);
}

private buildAccountDetails(txns: UnifiedTransaction[]) {

  const balances: Record<string, {
    chain: string;
    address: string;
    amount: number;
    name?: string;
    symbol?: string;
  }> = {};

  for (const tx of txns) {

    if (tx.assetInAddress && tx.amountIn) {
      const key = `${tx.chain}-${tx.assetInAddress}`;

      if (!balances[key]) {
        balances[key] = {
          chain: tx.chain || '',
          address: tx.assetInAddress,
          name: tx.assetInTokenName || '',
          symbol: tx.assetInSymbol || '',
          amount: 0
        };
      }

      balances[key].amount += tx.amountIn;
    }

    if (tx.assetOutAddress && tx.amountOut) {
      const key = `${tx.chain}-${tx.assetOutAddress}`;

      if (!balances[key]) {
        balances[key] = {
          chain: tx.chain || '',
          address: tx.assetOutAddress,
          name: tx.assetOutTokenName || '',
          symbol: tx.assetOutSymbol || '',
          amount: 0
        };
      }

      balances[key].amount -= tx.amountOut;
    }
  }

  return balances;
}

async buildAccountSummary(txns: UnifiedTransaction[], walletAddress?: string) {

  // 1️⃣ enrich historical USD first
  txns = await this.populateUSDValues(txns);

  // 2️⃣ build balances
  const balances = this.buildAccountDetails(txns);

  const uniqueTokens = Object.keys(balances).map(key => {
    const [chain, address] = key.split('-');
    return { chain, address };
  });

  const currentPrices = await this.priceOracle.fetchCurrentPrices(uniqueTokens);

  const round = (n: number) => Number(n.toFixed(6));

  const tokens = Object.entries(balances)
    .filter(([, data]) => data.amount !== 0)
    .map(([key, data]) => {

      const [chain, address] = key.split('-');
      const priceKey = `${chain}:${address}`;

      const price = currentPrices?.[priceKey]?.price ?? 0;

      return {
        chainId: chain,
        tokenAddress: address,
        balance: round(data.amount),
        name: data.name || '',
        symbol: data.symbol || '',
        priceCurrentUSD: round(price),
        valueCurrentUSD: round(data.amount * price),
      };
    });

  const totalCurrentUSD = round(
    tokens.reduce((sum, t) => sum + t.valueCurrentUSD, 0)
  );

  return {
    accountDetails: {
      address: walletAddress ?? "",
      walletAddress: walletAddress ?? "",
      tokens,
      totalCurrentUSD
    },
    transactions: txns,
  };
}

async populateUSDValues(
  transactions: UnifiedTransaction[],
): Promise<UnifiedTransaction[]> {

  if (!transactions.length) return transactions;

  await this.priceOracle.fetchPricesForTxs(transactions);

  return transactions.map((tx) => {

    const inPrice = tx.assetIn
      ? this.priceOracle.getPrice(tx.chain, tx.assetInAddress, tx.timestamp)
      : 0;

    const outPrice = tx.assetOut
      ? this.priceOracle.getPrice(tx.chain, tx.assetOutAddress, tx.timestamp)
      : 0;

    return {
      ...tx,
      assetInUSD: tx.amountIn ? tx.amountIn * inPrice : 0,
      assetOutUSD: tx.amountOut ? tx.amountOut * outPrice : 0,
    };
  });
}
  
async ingest(data: { chain?: SupportedChain; address: string }): Promise<{ transactions: UnifiedTransaction[]; accountDetails: any }> {
    if (!data?.address) {
      throw new BadRequestException('address is required');
    }

    const { address } = data;
    let chain: SupportedChain;
    try {
      chain = detectChainFamily(address) === 'evm' ? 'evm' : 'solana';
    } catch (e) {
      throw e instanceof BadRequestException ? e : new BadRequestException(e?.message || 'Invalid wallet address');
    }
    // SOLANA
    if (chain === 'solana') {
      try {
        const solanaAdapter = new SolanaAdapter();
        const txns = await solanaAdapter.fetchAndNormalize(address);
        return await this.buildAccountSummary(txns, address);
      } catch (e: any) {
        const status = e?.response?.status;
        if (status === 429) {
          throw new BadRequestException(
            'Rate limit exceeded. The data provider (Helius) is limiting requests. Please try again in a few minutes.'
          );
        }
        const msg = e?.response?.data?.message ?? e?.message ?? 'Failed to fetch Solana data';
        throw new BadRequestException(msg);
      }
    }

    // EVM CHAINS
    const rpcMap: Record<string, string> = {
      ethereum: process.env.ETH_RPC || '',
      polygon: process.env.POLYGON_RPC || '',
      arbitrum: process.env.ARB_RPC || '',
      optimism: process.env.OP_RPC || '',
      base: process.env.BASE_RPC || '',
      // polygon_zkevm: process.env.POLYGON_ZKEVM_RPC || '',
      // tron: process.env.TRON_RPC || '',
      // zksync: process.env.ZK_SYNC_RPC || '',
      // bnb_smart_chain: process.env.BNB_SMART_CHAIN_RPC || '',
      // avalanche: process.env.AVALANCHE_RPC || '',
    };

    if (chain === 'evm') {
      let txns: UnifiedTransaction[] = [];

      const promises = Object.entries(rpcMap).map(async ([chain, rpcUrl]) => {
        if (!rpcUrl) {
          console.log(`RPC not configured for ${chain}`);
          return [];
        }

        try {
          const evmAdapter = new EvmAdapter(rpcUrl);
          const txns_ = await evmAdapter.fetchAndNormalize(address);
          console.log(`Fetched ${txns_.length} txns from ${chain}`);
          return this.populateUSDValues(txns_);
        } catch (error) {
          console.log(`Error fetching from ${chain}:`, error?.message || error);
          return [];
        }
      });

      try {
        const results = await Promise.all(promises);
        txns = results.flat();
      } catch (err) {
        console.log('Unexpected error in multi-chain ingestion:', err);
      }

      return this.buildAccountSummary(txns, address);
  }

    const rpcUrl = rpcMap[chain];

    if (rpcUrl) {
      const evmAdapter = new EvmAdapter(rpcUrl);
      let txns_ = await evmAdapter.fetchAndNormalize(address);
      return this.buildAccountSummary(txns_, address);
    }
    throw new BadRequestException(`Unsupported chain: ${chain}`);
  }
}
