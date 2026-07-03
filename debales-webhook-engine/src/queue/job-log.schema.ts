import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

// A JobLog records the result of processing one rule against one event
// This is what shows up in the dashboard — every job, its status, errors, etc.
// Tenants use this to see what ran, what failed, and replay failures

@Schema({ timestamps: true })
export class JobLog extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Tenant', required: true, index: true })
  tenantId: Types.ObjectId;

  // Which incoming event triggered this job?
  @Prop({ type: Types.ObjectId, ref: 'WebhookEvent', required: true })
  eventId: Types.ObjectId;

  // Which rule was being evaluated?
  @Prop({ type: Types.ObjectId, ref: 'Rule', required: true })
  ruleId: Types.ObjectId;

  // BullMQ assigns a job ID — we store it so we can replay the job
  @Prop()
  bullJobId: string;

  // Current status of this job
  @Prop({ enum: ['queued', 'processing', 'completed', 'failed'], default: 'queued' })
  status: string;

  // What the action produced (e.g. "Slack message sent")
  @Prop({ type: Object })
  result: Record<string, any>;

  // If it failed, what was the error?
  @Prop()
  error: string;

  // How many times has this job been attempted?
  @Prop({ default: 0 })
  attempts: number;
}

export const JobLogSchema = SchemaFactory.createForClass(JobLog);
