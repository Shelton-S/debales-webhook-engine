import { Controller, Post, Get, Body, Param, Headers, HttpCode } from '@nestjs/common';
import { WebhooksService } from './webhooks.service';

@Controller('webhooks')
export class WebhooksController {
  constructor(private webhooksService: WebhooksService) {}

  // POST /webhooks/:tenantId/ingest
  // This is the URL external platforms (Shopify etc.) send events to
  // It must respond with 200 FAST — otherwise Shopify will retry and retry
  @Post(':tenantId/ingest')
  @HttpCode(200)
  async ingest(
    @Param('tenantId') tenantId: string,
    @Headers('x-source') source: string,
    @Headers('x-event-type') eventType: string,
    @Body() payload: Record<string, any>,
  ) {
    const result = await this.webhooksService.ingest(
      tenantId,
      source || 'unknown',
      eventType || 'unknown',
      payload,
    );
    // Return 200 immediately — actual processing happens in background queue
    return { status: 'accepted', ...result };
  }

  // GET /webhooks/:tenantId/events
  // Dashboard uses this to show received events
  @Get(':tenantId/events')
  async getEvents(@Param('tenantId') tenantId: string) {
    return this.webhooksService.getEvents(tenantId);
  }
}
