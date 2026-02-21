import axios from 'axios';
import { ChainAdapter } from './chain-adapter.interface';
import { UnifiedTransaction } from '../../common/interfaces/unified-transaction.interface';

export class EthereumAdapter implements ChainAdapter {
  private ALCHEMY_URL = process.env.ALCHEMY_RPC_URL || '';

  async fetchTransactions(address: string): Promise<any[]> {
    if (this.ALCHEMY_URL === '') {
        throw new Error('ALCHEMY_RPC_URL not set in environment variables');
    }
    const response = await axios.post(this.ALCHEMY_URL, {
      jsonrpc: '2.0',
      id: 1,
      method: 'alchemy_getAssetTransfers',
      params: [
        {
          fromBlock: '0x0',
          toBlock: 'latest',
          fromAddress: address,
          category: ['external', 'erc20'],
          withMetadata: true,
          maxCount: '0x32',
        },
      ],
    });

    return response.data.result.transfers;
  }

  normalizeTransactions(rawTxs: any[], address: string): UnifiedTransaction[] {
    const grouped = rawTxs.reduce((acc: Record<string, any[]>, tx: any) => {
        if (!acc[tx.hash]) acc[tx.hash] = [];
        acc[tx.hash].push(tx);
        return acc;
    }, {});

    const normalized: UnifiedTransaction[] = [];

    for (const hash in grouped) {
        const transfers = grouped[hash];

        const outgoing = transfers.filter(
        (tx) => tx.from?.toLowerCase() === address.toLowerCase()
        );

        const incoming = transfers.filter(
        (tx) => tx.to?.toLowerCase() === address.toLowerCase()
        );

        const timestamp = new Date(
        transfers[0].metadata.blockTimestamp
        ).getTime();

        // SWAP: both outgoing and incoming exist
        if (outgoing.length > 0 && incoming.length > 0) {
        normalized.push({
            txHash: hash,
            timestamp,
            assetOut: outgoing[0].asset,
            amountOut: Number(outgoing[0].value),
            assetIn: incoming[0].asset,
            amountIn: Number(incoming[0].value),
            chain: 'ethereum',
            txType: 'swap',
        });
        }

        // SELL: only outgoing
        else if (outgoing.length > 0) {
        normalized.push({
            txHash: hash,
            timestamp,
            assetOut: outgoing[0].asset,
            amountOut: Number(outgoing[0].value),
            chain: 'ethereum',
            txType: 'sell',
        });
        }

        // BUY: only incoming
        else if (incoming.length > 0) {
        normalized.push({
            txHash: hash,
            timestamp,
            assetIn: incoming[0].asset,
            amountIn: Number(incoming[0].value),
            chain: 'ethereum',
            txType: 'buy',
        });
        }
  }

  return normalized;
}

  async fetchAndNormalize(address: string): Promise<UnifiedTransaction[]> {
    const raw = await this.fetchTransactions(address);
    return this.normalizeTransactions(raw, address);
  }
}