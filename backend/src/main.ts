import * as dotenv from "dotenv";
import * as path from "path";

// 👇 points to project-root/.env
dotenv.config({
  path: path.resolve(__dirname, "../../.env")
});

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
