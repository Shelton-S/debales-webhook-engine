import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

// This stores every incoming webhook event in MongoDB
// Think of it like a "received messages" inbox
@Schema({ timestamps: true })
export class WebhookEvent extends Document {
  // Which company does this event belong to?
  @Prop({ type: Types.ObjectId, ref: 'Tenant', required: true, index: true })
  tenantId: Types.ObjectId;

  // Where did this webhook come from? e.g. "shopify", "stripe"
  @Prop({ required: true })
  source: string;

  // What happened? e.g. "order.created", "payment.failed"
  @Prop({ required: true })
  eventType: string;

  // The actual data Shopify/Stripe sent us (stored as flexible JSON)
  @Prop({ type: Object, required: true })
  payload: Record<string, any>;

  // Deduplication key — if the same event arrives twice, we reject the duplicate
  // This is calculated from the payload hash so identical events are caught
  @Prop({ required: true, unique: true })
  idempotencyKey: string;

  // What happened to this event? Did we process it?
  @Prop({ enum: ['received', 'processing', 'completed', 'failed'], default: 'received' })
  status: string;
}

export const WebhookEventSchema = SchemaFactory.createForClass(WebhookEvent);
