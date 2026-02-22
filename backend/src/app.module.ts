import { Module } from '@nestjs/common';
import * as path from "path";
import { ConfigModule } from '@nestjs/config';
import { IngestionModule } from './ingestion/ingestion.module';
import { SimulateModule } from "./api/simulate/simulate.module";
import { ComplianceModule } from "./api/compliance/compliance.module";


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        path.resolve(process.cwd(), ".env"),
        path.resolve(process.cwd(), "../.env"),
        path.resolve(__dirname, "../.env"),
        path.resolve(__dirname, "../../.env"),
      ],
    }),
    IngestionModule,
    SimulateModule,
    ComplianceModule,
  ],
})

export class AppModule {}
