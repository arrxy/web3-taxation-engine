// ingestion.controller.ts

import { Controller, Post, Body, BadRequestException } from '@nestjs/common';
import { IngestionService } from './ingestion.service';

@Controller('ingest')
export class IngestionController {
  constructor(private readonly ingestionService: IngestionService) {}

  @Post()
  async ingest(@Body() body: any) {
    if (!body || typeof body !== 'object') {
      throw new BadRequestException('Request body must be an object with "address"');
    }
    const address = body.address;
    if (typeof address !== 'string' || !address.trim()) {
      throw new BadRequestException('"address" is required and must be a non-empty string');
    }
    try {
      return await this.ingestionService.ingest({ address: address.trim() });
    } catch (err: any) {
      if (err?.status === 400 || err instanceof BadRequestException) {
        throw err;
      }
      const message = err?.message || 'Ingest failed';
      throw new BadRequestException(message);
    }
  }
}