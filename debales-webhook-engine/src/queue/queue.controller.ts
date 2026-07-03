import { Controller, Get, Post, Param } from '@nestjs/common';
import { QueueService } from './queue.service';

@Controller('tenants/:tenantId/jobs')
export class QueueController {
  constructor(private queueService: QueueService) {}

  // GET /tenants/:tenantId/jobs — get all job logs (for dashboard)
  @Get()
  async getJobLogs(@Param('tenantId') tenantId: string) {
    return this.queueService.getJobLogs(tenantId);
  }

  // POST /tenants/:tenantId/jobs/:jobLogId/replay
  // Tenant clicks "replay" on a failed job in the dashboard
  @Post(':jobLogId/replay')
  async replayJob(
    @Param('tenantId') tenantId: string,
    @Param('jobLogId') jobLogId: string,
  ) {
    const newJobId = await this.queueService.replayJob(jobLogId, tenantId);
    return { replayed: true, newJobId };
  }
}
