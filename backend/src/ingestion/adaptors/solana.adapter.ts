import axios from 'axios';
import { ChainAdapter } from './chain-adapter.interface';
import { UnifiedTransaction } from '../../common/interfaces/unified-transaction.interface';

export class SolanaAdapter implements ChainAdapter {
  private HELIUS_API_KEY = process.env.HELIUS_API_KEY || '';

  async fetchTransactions(address: string): Promise<any[]> {
    if (!this.HELIUS_API_KEY) {
      throw new Error('HELIUS_API_KEY not set');
    }

    const url = `https://api.helius.xyz/v0/addresses/${address}/transactions?api-key=${this.HELIUS_API_KEY}&limit=30`;

    const response = await axios.get(url);

    return response.data;
  }

  normalizeTransactions(rawTxs: any[], address: string): UnifiedTransaction[] {
    const normalized: UnifiedTransaction[] = [];

    for (const tx of rawTxs) {
      const signature = tx.signature;
      const timestamp = tx.timestamp ? tx.timestamp * 1000 : Date.now();

      const tokenTransfers = tx.tokenTransfers || [];
      const nativeTransfers = tx.nativeTransfers || [];

      const outgoing: any[] = [];
      const incoming: any[] = [];

      // 🔹 Token Transfers (SPL tokens)
      for (const transfer of tokenTransfers) {
        if (transfer.fromUserAccount === address) {
          outgoing.push({
            asset: transfer.mint,
            amount: Number(transfer.tokenAmount),
          });
        }

        if (transfer.toUserAccount === address) {
          incoming.push({
            asset: transfer.mint,
            amount: Number(transfer.tokenAmount),
          });
        }
      }

      // 🔹 Native SOL Transfers
      for (const transfer of nativeTransfers) {
        if (transfer.fromUserAccount === address) {
          outgoing.push({
            asset: 'SOL',
            amount: Number(transfer.amount) / 1e9, // lamports → SOL
          });
        }

        if (transfer.toUserAccount === address) {
          incoming.push({
            asset: 'SOL',
            amount: Number(transfer.amount) / 1e9,
          });
        }
      }

      // ---- CLASSIFICATION ----

      if (incoming.length > 0 && outgoing.length > 0) {
        normalized.push({
          txHash: signature,
          timestamp,
          assetOut: outgoing[0].asset,
          amountOut: outgoing[0].amount,
          assetIn: incoming[0].asset,
          amountIn: incoming[0].amount,
          chain: 'solana',
          txType: 'swap',
        });
      }

      else if (outgoing.length > 0) {
        normalized.push({
          txHash: signature,
          timestamp,
          assetOut: outgoing[0].asset,
          amountOut: outgoing[0].amount,
          chain: 'solana',
          txType: 'sell',
        });
      }

      else if (incoming.length > 0) {
        normalized.push({
          txHash: signature,
          timestamp,
          assetIn: incoming[0].asset,
          amountIn: incoming[0].amount,
          chain: 'solana',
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