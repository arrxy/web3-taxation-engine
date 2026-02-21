import axios from 'axios';
import { ChainAdapter } from './chain-adapter.interface';
import {
  UnifiedTransaction,
  SupportedChain,
} from '../../common/interfaces/unified-transaction.interface';

const CHAIN_ID_MAP: Record<string, SupportedChain> = {
  '0x1': 'ethereum',
  '0x89': 'polygon',
  '0xa4b1': 'arbitrum',
  '0xa': 'optimism',
  '0x2105': 'base',
};
const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';
export class EvmAdapter implements ChainAdapter {
  private detectedChain: SupportedChain | null = null;

  constructor(private rpcUrl: string) {}

  private async detectChain(): Promise<SupportedChain> {
    if (this.detectedChain) return this.detectedChain;

    const res = await axios.post(this.rpcUrl, {
      jsonrpc: '2.0',
      id: 1,
      method: 'eth_chainId',
      params: [],
    });

    const chainId = res.data.result;

    const mapped = CHAIN_ID_MAP[chainId];

    if (!mapped) {
      throw new Error(`Unsupported chainId: ${chainId}`);
    }

    this.detectedChain = mapped;
    return mapped;
  }

  async fetchTransactions(address: string): Promise<any[]> {
    const lowerAddress = address.toLowerCase();

    const [outgoingRes, incomingRes] = await Promise.all([
      axios.post(this.rpcUrl, {
        jsonrpc: '2.0',
        id: 1,
        method: 'alchemy_getAssetTransfers',
        params: [
          {
            fromBlock: '0x0',
            toBlock: 'latest',
            fromAddress: lowerAddress,
            category: ['external', 'erc20'],
            withMetadata: true,
            maxCount: '0x32',
          },
        ],
      }),
      axios.post(this.rpcUrl, {
        jsonrpc: '2.0',
        id: 2,
        method: 'alchemy_getAssetTransfers',
        params: [
          {
            fromBlock: '0x0',
            toBlock: 'latest',
            toAddress: lowerAddress,
            category: ['external', 'erc20'],
            withMetadata: true,
            maxCount: '0x32',
          },
        ],
      }),
    ]);

    const outgoing = outgoingRes.data.result.transfers || [];
    const incoming = incomingRes.data.result.transfers || [];

    return [...outgoing, ...incoming];
  }

  normalizeTransactions(rawTxs: any[], address: string): UnifiedTransaction[] {
    const lowerAddress = address.toLowerCase();
    const grouped = rawTxs.reduce((acc: Record<string, any[]>, tx: any) => {
      if (!acc[tx.hash]) acc[tx.hash] = [];
      acc[tx.hash].push(tx);
      return acc;
    }, {});

    const normalized: UnifiedTransaction[] = [];

    for (const hash in grouped) {
      const transfers = grouped[hash];

      const timestamp = new Date(
        transfers[0].metadata.blockTimestamp
      ).getTime();

      const outgoing = transfers.filter(
        (tx) => tx.from?.toLowerCase() === lowerAddress
      );

      const incoming = transfers.filter(
        (tx) => tx.to?.toLowerCase() === lowerAddress
      );

      if (incoming.length > 0 && outgoing.length > 0) {
        normalized.push({
          txHash: hash,
          timestamp,
          assetOut: outgoing[0].asset,
          assetOutSymbol: outgoing[0].asset,
          assetOutAddress: outgoing[0].rawContract?.address ?? ZERO_ADDRESS,
          amountOut: Number(outgoing[0].value),
          assetIn: incoming[0].asset,
          assetInSymbol: incoming[0].asset,
          assetInAddress: incoming[0].rawContract?.address ?? ZERO_ADDRESS,
          amountIn: Number(incoming[0].value),
          chain: this.detectedChain!, // will be set before use
          txType: 'swap',
        });
      } else if (outgoing.length > 0) {
        normalized.push({
          txHash: hash,
          timestamp,
          assetOut: outgoing[0].asset,
          assetOutSymbol: outgoing[0].asset,
          assetOutAddress: outgoing[0].rawContract?.address ?? ZERO_ADDRESS,
          amountOut: Number(outgoing[0].value),
          chain: this.detectedChain!,
          txType: 'sell',
        });
      } else if (incoming.length > 0) {
        normalized.push({
          txHash: hash,
          timestamp,
          assetIn: incoming[0].asset,
          assetInSymbol: incoming[0].asset,
          assetInAddress: incoming[0].rawContract?.address ?? ZERO_ADDRESS,
          amountIn: Number(incoming[0].value),
          chain: this.detectedChain!,
          txType: 'buy',
        });
      }
    }

    return normalized;
  }

  async fetchAndNormalize(address: string): Promise<UnifiedTransaction[]> {
    const chain = await this.detectChain();
    const raw = await this.fetchTransactions(address);
    const normalized = this.normalizeTransactions(raw, address);

    // ensure chain is set (safe assignment)
    return normalized.map((tx) => ({
      ...tx,
      chain,
    }));
  }
}