import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

// A Rule is what a tenant configures to say:
// "WHEN event type X arrives from source Y, AND payload matches condition Z, DO action A"

@Schema({ timestamps: true })
export class Rule extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Tenant', required: true, index: true })
  tenantId: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  // Which event triggers this rule? e.g. "order.created"
  @Prop({ required: true })
  eventType: string;

  // Which source? e.g. "shopify"
  @Prop({ required: true })
  source: string;

  // Conditions to check against the payload
  // Example: [{ field: "total_price", operator: "gt", value: 500 }]
  // This means: "only trigger if order total > $500"
  @Prop({ type: [Object], default: [] })
  conditions: Array<{
    field: string;       // which field in the payload to check
    operator: string;   // "eq", "gt", "lt", "contains"
    value: any;         // what to compare against
  }>;

  // What to do when conditions match
  // Example: [{ type: "slack_notify", config: { message: "Big order!" } }]
  @Prop({ type: [Object], required: true })
  actions: Array<{
    type: string;       // "slack_notify" or "webhook_call"
    config: Record<string, any>;
  }>;

  @Prop({ default: true })
  isActive: boolean;
}

export const RuleSchema = SchemaFactory.createForClass(Rule);
