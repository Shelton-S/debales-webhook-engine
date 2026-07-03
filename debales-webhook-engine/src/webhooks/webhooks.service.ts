import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { createHash } from 'crypto';
import { WebhookEvent } from './webhook-event.schema';
import { Tenant } from '../tenants/tenant.schema';
import { QueueService } from '../queue/queue.service';

@Injectable()
export class WebhooksService {
  constructor(
    @InjectModel(WebhookEvent.name) private eventModel: Model<WebhookEvent>,
    @InjectModel(Tenant.name) private tenantModel: Model<Tenant>,
    private queueService: QueueService,
  ) {}

  // This is called when a webhook arrives
  // It must return a 200 response FAST — before doing any real work
  async ingest(tenantId: string, source: string, eventType: string, payload: Record<string, any>) {
    // Step 1: Make sure the tenant exists
    const tenant = await this.tenantModel.findById(tenantId);
    if (!tenant) throw new NotFoundException('Tenant not found');

    // Step 2: Generate an idempotency key
    // This is a fingerprint of the event — if the same event arrives twice,
    // the key will be identical and MongoDB will reject the duplicate (unique index)
    const idempotencyKey = this.generateIdempotencyKey(tenantId, source, eventType, payload);

    // Step 3: Try to save the event — if duplicate, throw a conflict error
    try {
      const event = await this.eventModel.create({
        tenantId: new Types.ObjectId(tenantId),
        source,
        eventType,
        payload,
        idempotencyKey,
        status: 'received',
      });

      // Step 4: Push to the queue for async processing
      // We do NOT process rules here — that would be slow and block the response
      await this.queueService.enqueueEvent(event._id.toString(), tenantId);

      return { accepted: true, eventId: event._id };

    } catch (err) {
      // MongoDB duplicate key error code = 11000
      if (err.code === 11000) {
        throw new ConflictException('Duplicate event — already received and processing');
      }
      throw err;
    }
  }

  // Create a unique fingerprint for an event
  // Same tenant + source + eventType + payload = same hash = duplicate detected
  private generateIdempotencyKey(tenantId: string, source: string, eventType: string, payload: any): string {
    const raw = `${tenantId}:${source}:${eventType}:${JSON.stringify(payload)}`;
    return createHash('sha256').update(raw).digest('hex');
  }

  // Get all events for a tenant (for the dashboard)
  async getEvents(tenantId: string) {
    return this.eventModel
      .find({ tenantId: new Types.ObjectId(tenantId) })
      .sort({ createdAt: -1 })
      .limit(50);
  }
}
