import { Module } from '@nestjs/common';
import { BatchPriceOracle } from './coingecko.oracle';
import { DefiLlamaOracle } from './defiLlama.oracle';
import { PRICE_ORACLE } from './oracle.constants';

@Module({
  providers: [
    {
      provide: PRICE_ORACLE,
    //   useClass: BatchPriceOracle,
        useClass: DefiLlamaOracle,
    },
  ],
  exports: [PRICE_ORACLE],
})
export class OracleModule {}