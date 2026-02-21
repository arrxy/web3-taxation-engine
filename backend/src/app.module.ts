import { Module } from '@nestjs/common';
import * as path from "path";
import { ConfigModule } from '@nestjs/config';
import { IngestionModule } from './ingestion/ingestion.module';
import { SimulateModule } from "./api/simulate/simulate.module";


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: path.resolve(__dirname, "../.env")
    }),
    IngestionModule,
    SimulateModule,
  ],
})

export class AppModule {}
