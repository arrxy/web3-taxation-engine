import axios from 'axios';
import { ChainAdapter } from './chain-adapter.interface';
import { UnifiedTransaction } from '../../common/interfaces/unified-transaction.interface';

const WSOL_MINT = 'So11111111111111111111111111111111111111112';
export class SolanaAdapter implements ChainAdapter {
  private HELIUS_API_KEY = process.env.HELIUS_API_KEY || '';

private tokenCache: Record<string, any> = {};

private async resolveTokenMetadata(mints: string[]): Promise<void> {
  const unknownMints = mints.filter(m => !this.tokenCache[m]);

  if (unknownMints.length === 0) return;

  const url = `https://api.helius.xyz/v0/tokens/metadata?api-key=${this.HELIUS_API_KEY}`;

  const response = await axios.post(url, {
    mintAccounts: unknownMints,
  });

  for (const token of response.data) {
    let t = token;
    this.tokenCache[token.mint] = {
      name: token.onChainData?.data?.name || 'Unknown',
      symbol: token.onChainData?.data?.symbol || 'UNKNOWN',
    };
  }
}

async fetchTransactions(address: string): Promise<any[]> {
  if (!this.HELIUS_API_KEY) {
    throw new Error('HELIUS_API_KEY not set');
  }

  const allTxs: any[] = [];
  let before: string | undefined = undefined;

  while (true) {

    const url = new URL(
      `https://api.helius.xyz/v0/addresses/${address}/transactions`
    );

    url.searchParams.append('api-key', this.HELIUS_API_KEY);
    url.searchParams.append('limit', '100');

    if (before) {
      url.searchParams.append('before', before);
    }

    let response;
    try {
      response = await axios.get(url.toString());
    } catch (err: any) {
      if (err?.response?.status === 429) {
        await new Promise(r => setTimeout(r, 3000));
        response = await axios.get(url.toString());
      } else {
        throw err;
      }
    }
    const batch = response.data;

    if (!batch || batch.length === 0) {
      break;
    }

    allTxs.push(...batch);

    // Prepare next page
    before = batch[batch.length - 1].signature;

    console.log(`Fetched ${allTxs.length} transactions so far...`);

    // If less than 100 returned → last page
    if (batch.length < 100) {
      break;
    }
  }

  return allTxs;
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

      //  Native SOL Transfers
      for (const transfer of nativeTransfers) {
        if (transfer.fromUserAccount === address) {
          outgoing.push({
            asset: WSOL_MINT,
            amount: Number(transfer.amount) / 1e9,
          });
        }

        if (transfer.toUserAccount === address) {
          incoming.push({
            asset: WSOL_MINT,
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
          assetOutTokenName: this.tokenCache[outgoing[0].asset]?.name,
          assetOutSymbol: this.tokenCache[outgoing[0].asset]?.symbol,
          assetInSymbol: this.tokenCache[incoming[0].asset]?.symbol,
          assetInTokenName: this.tokenCache[incoming[0].asset]?.name,
          assetIn: incoming[0].asset,
          assetInAddress: incoming[0].asset,
          assetOutAddress: outgoing[0].asset,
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
          assetOutAddress: outgoing[0].asset,
          assetOutTokenName: this.tokenCache[outgoing[0].asset]?.name,
          assetOutSymbol: this.tokenCache[outgoing[0].asset]?.symbol,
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
          assetInAddress: incoming[0].asset,
          assetInSymbol: this.tokenCache[incoming[0].asset]?.symbol,
          assetInTokenName: this.tokenCache[incoming[0].asset]?.name,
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
    const allMints = new Set<string>();

    for (const tx of raw) {
      for (const t of tx.tokenTransfers || []) {
        allMints.add(t.mint);
      }
    }

    await this.resolveTokenMetadata([...allMints]);
    return this.normalizeTransactions(raw, address);
  }
}