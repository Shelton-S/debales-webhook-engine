import { Injectable, OnModuleInit } from '@nestjs/common';
import { Queue, Worker, Job } from 'bullmq';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { JobLog } from './job-log.schema';
import { WebhookEvent } from '../webhooks/webhook-event.schema';
import { RuleEngineService } from '../rules/rule-engine.service';
import { ActionsService } from '../actions/actions.service';

// BullMQ is a job queue backed by Redis
// Think of it like a to-do list that workers pick up and process
// If the worker crashes, Redis still has the job — so it gets retried

const REDIS_CONNECTION = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379') || 6379,
  ...(process.env.REDIS_PASSWORD && { password: process.env.REDIS_PASSWORD }),
  ...(process.env.REDIS_TLS === 'true' && { tls: {} }),
};

const QUEUE_NAME = 'webhook-events';

@Injectable()
export class QueueService implements OnModuleInit {
  private queue: Queue;
  private worker: Worker;

  constructor(
    @InjectModel(JobLog.name) private jobLogModel: Model<JobLog>,
    @InjectModel(WebhookEvent.name) private eventModel: Model<WebhookEvent>,
    private ruleEngine: RuleEngineService,
    private actionsService: ActionsService,
  ) {}

  onModuleInit() {
    // Create the queue (the to-do list stored in Redis)
    this.queue = new Queue(QUEUE_NAME, { connection: REDIS_CONNECTION });

    // Create the worker (the thing that picks up and processes jobs)
    // If this worker crashes mid-job, BullMQ automatically re-queues the job
    this.worker = new Worker(QUEUE_NAME, this.processJob.bind(this), {
      connection: REDIS_CONNECTION,
      concurrency: 5, // process up to 5 jobs simultaneously
    });

    this.worker.on('failed', (job, err) => {
      console.error(`Job ${job?.id} failed: ${err.message}`);
    });
  }

  // Called when a webhook arrives — just adds to queue and returns immediately
  // This is why the HTTP response is FAST — we don't do any real work here
  async enqueueEvent(eventId: string, tenantId: string) {
    const job = await this.queue.add(
      'process-event',
      { eventId, tenantId },
      {
        attempts: 3,        // retry up to 3 times if it fails
        backoff: { type: 'exponential', delay: 2000 }, // wait longer between each retry
        removeOnComplete: false,
        removeOnFail: false,
      },
    );
    return job.id;
  }

  // This is the actual processing — runs OUTSIDE the HTTP request in the background
  private async processJob(job: Job) {
    const { eventId, tenantId } = job.data;

    // Get the event from MongoDB
    const event = await this.eventModel.findById(eventId);
    if (!event) throw new Error(`Event ${eventId} not found`);

    await this.eventModel.findByIdAndUpdate(eventId, { status: 'processing' });

    // Find all rules that match this event
    const matchingRules = await this.ruleEngine.findMatchingRules(
      tenantId,
      event.source,
      event.eventType,
      event.payload,
    );

    if (matchingRules.length === 0) {
      await this.eventModel.findByIdAndUpdate(eventId, { status: 'completed' });
      return { matched: 0 };
    }

    // For each matching rule, run all its actions and log the result
    for (const rule of matchingRules) {
      const jobLog = await this.jobLogModel.create({
        tenantId: new Types.ObjectId(tenantId),
        eventId: new Types.ObjectId(eventId),
        ruleId: rule._id,
        bullJobId: job.id,
        status: 'processing',
        attempts: job.attemptsMade + 1,
      });

      try {
        const results: any[] = [];
        for (const action of rule.actions) {
          const result = await this.actionsService.execute(action.type, action.config, event.payload);
          results.push(result);
        }

        // Mark job log as completed
        await this.jobLogModel.findByIdAndUpdate(jobLog._id, {
          status: 'completed',
          result: { actions: results },
        });

      } catch (err) {
        // Mark as failed and store the error message for visibility
        await this.jobLogModel.findByIdAndUpdate(jobLog._id, {
          status: 'failed',
          error: err.message,
        });
        throw err; // re-throw so BullMQ knows to retry the job
      }
    }

    await this.eventModel.findByIdAndUpdate(eventId, { status: 'completed' });
    return { matched: matchingRules.length };
  }

  // Replay a failed job — tenant clicks "replay" in the dashboard
  async replayJob(jobLogId: string, tenantId: string) {
    const log = await this.jobLogModel.findOne({
      _id: new Types.ObjectId(jobLogId),
      tenantId: new Types.ObjectId(tenantId), // tenant isolation — can only replay own jobs
    });
    if (!log) throw new Error('Job log not found');

    // Re-enqueue the original event
    return this.enqueueEvent(log.eventId.toString(), tenantId);
  }

  // Get job logs for dashboard
  async getJobLogs(tenantId: string) {
    return this.jobLogModel
      .find({ tenantId: new Types.ObjectId(tenantId) })
      .populate('eventId')
      .populate('ruleId')
      .sort({ createdAt: -1 })
      .limit(100);
  }
}
