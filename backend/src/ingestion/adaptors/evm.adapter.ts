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

  private tokenCache: Record<string, {
    name: string;
    symbol: string;
    decimals: number;
  }> = {};

  private async resolveTokenMetadata(contractAddresses: string[]) {
  const unknown = contractAddresses.filter(
    (addr) => !this.tokenCache[addr] && addr !== ZERO_ADDRESS
  );

  if (unknown.length === 0) return;

  const requests = unknown.map((address, index) =>
    axios.post(this.rpcUrl, {
      jsonrpc: '2.0',
      id: index,
      method: 'alchemy_getTokenMetadata',
      params: [address],
    })
  );

  const responses = await Promise.all(requests);

  responses.forEach((res, idx) => {
    const metadata = res.data.result;
    const address = unknown[idx];

    if (!metadata) return;

    this.tokenCache[address] = {
      name: metadata.name || 'Unknown',
      symbol: metadata.symbol || 'UNKNOWN',
      decimals: metadata.decimals ?? 18,
    };
  });
  }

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
        const outContract = outgoing[0].rawContract?.address ?? ZERO_ADDRESS;

        const outMeta = outContract === ZERO_ADDRESS
            ? { name: 'Ether', symbol: 'ETH', decimals: 18 }
            : this.tokenCache[outContract];

        const inContract = incoming[0].rawContract?.address ?? ZERO_ADDRESS;
        const inMeta = inContract === ZERO_ADDRESS
            ? { name: 'Ether', symbol: 'ETH', decimals: 18 }
            : this.tokenCache[inContract];

        normalized.push({
          txHash: hash,
          timestamp,
          assetOut: outgoing[0].asset,
          assetOutSymbol: outgoing[0].asset,
          assetOutTokenName: outMeta?.name,
          assetOutAddress: outgoing[0].rawContract?.address ?? ZERO_ADDRESS,
          amountOut: Number(outgoing[0].value),
          assetIn: incoming[0].asset,
          assetInSymbol: incoming[0].asset,
          assetInTokenName: inMeta?.name,
          assetInAddress: incoming[0].rawContract?.address ?? ZERO_ADDRESS,
          amountIn: Number(incoming[0].value),
          chain: this.detectedChain!, // will be set before use
          txType: 'swap',
        });
      } else if (outgoing.length > 0) {
        const outContract = outgoing[0].rawContract?.address ?? ZERO_ADDRESS;

        const outMeta = outContract === ZERO_ADDRESS
            ? { name: 'Ether', symbol: 'ETH', decimals: 18 }
            : this.tokenCache[outContract];

        normalized.push({
          txHash: hash,
          timestamp,
          assetOut: outgoing[0].asset,
          assetOutTokenName: outMeta?.name,
          assetOutSymbol: outgoing[0].asset,
          assetOutAddress: outgoing[0].rawContract?.address ?? ZERO_ADDRESS,
          amountOut: Number(outgoing[0].value),
          chain: this.detectedChain!,
          txType: 'sell',
        });
      } else if (incoming.length > 0) {

        const inContract = incoming[0].rawContract?.address ?? ZERO_ADDRESS;
        const inMeta = inContract === ZERO_ADDRESS
            ? { name: 'Ether', symbol: 'ETH', decimals: 18 }
            : this.tokenCache[inContract];
        normalized.push({
          txHash: hash,
          timestamp,
          assetIn: incoming[0].asset,
          assetInTokenName: inMeta?.name,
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

    const allContracts = new Set<string>();

    for (const tx of raw) {
      const addr = tx.rawContract?.address;
      if (addr && addr !== ZERO_ADDRESS) {
        allContracts.add(addr.toLowerCase());
      }
    }

    await this.resolveTokenMetadata([...allContracts]);
    const normalized = this.normalizeTransactions(raw, address);

    // ensure chain is set (safe assignment)
    return normalized.map((tx) => ({
      ...tx,
      chain,
    }));
  }
}