import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

// A Tenant = a company using Debales (e.g. "Acme Corp")
// Multi-tenancy means one system serves many companies, data never mixes
@Schema({ timestamps: true })
export class Tenant extends Document {
  @Prop({ required: true, unique: true })
  name: string;

  // This secret is used to verify webhooks actually came from the right source
  @Prop({ required: true })
  webhookSecret: string;
}

export const TenantSchema = SchemaFactory.createForClass(Tenant);
