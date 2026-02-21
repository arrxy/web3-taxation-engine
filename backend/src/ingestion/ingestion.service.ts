import { Injectable, BadRequestException } from '@nestjs/common';
import { EthereumAdapter } from './adaptors/ethereum.adapter';
import { SolanaAdapter } from './adaptors/solana.adapter';
import { UnifiedTransaction } from '../common/interfaces/unified-transaction.interface';

@Injectable()
export class IngestionService {
  private ethereumAdapter = new EthereumAdapter();
  private solanaAdapter = new SolanaAdapter();

  async ingest(data: { chain: string; address: string }): Promise<UnifiedTransaction[]> {
    if (!data?.chain || !data?.address) {
      throw new BadRequestException('chain and address are required');
    }

    const { chain, address } = data;

    if (chain === 'ethereum') {
      return this.ethereumAdapter.fetchAndNormalize(address);
    }

    if (chain === 'solana') {
      return this.solanaAdapter.fetchAndNormalize(address);
    }

    throw new BadRequestException(`Unsupported chain: ${chain}`);
  }
}