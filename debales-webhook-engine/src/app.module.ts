import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';

// Schemas
import { Tenant, TenantSchema } from './tenants/tenant.schema';
import { WebhookEvent, WebhookEventSchema } from './webhooks/webhook-event.schema';
import { Rule, RuleSchema } from './rules/rule.schema';
import { JobLog, JobLogSchema } from './queue/job-log.schema';

// Services
import { WebhooksService } from './webhooks/webhooks.service';
import { RuleEngineService } from './rules/rule-engine.service';
import { ActionsService } from './actions/actions.service';
import { QueueService } from './queue/queue.service';

// Controllers
import { TenantsController } from './tenants/tenants.controller';
import { WebhooksController } from './webhooks/webhooks.controller';
import { RulesController } from './rules/rules.controller';
import { QueueController } from './queue/queue.controller';
import { DashboardController } from './dashboard/dashboard.controller';

@Module({
  imports: [
    // Load .env file automatically
    ConfigModule.forRoot({ isGlobal: true }),

    // Connect to MongoDB
    MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://localhost:27017/debales'),

    // Register all schemas (these become MongoDB collections)
    MongooseModule.forFeature([
      { name: Tenant.name, schema: TenantSchema },
      { name: WebhookEvent.name, schema: WebhookEventSchema },
      { name: Rule.name, schema: RuleSchema },
      { name: JobLog.name, schema: JobLogSchema },
    ]),
  ],
  controllers: [
    TenantsController,
    WebhooksController,
    RulesController,
    QueueController,
    DashboardController,
  ],
  providers: [
    WebhooksService,
    RuleEngineService,
    ActionsService,
    QueueService,
  ],
})
export class AppModule {}
