import { Injectable, Logger } from '@nestjs/common';

// This service executes the actual actions when a rule matches
// We have 2 action types:
//   1. slack_notify  — simulates sending a Slack message
//   2. webhook_call  — calls an external HTTP endpoint

@Injectable()
export class ActionsService {
  private readonly logger = new Logger(ActionsService.name);

  async execute(actionType: string, config: Record<string, any>, payload: Record<string, any>): Promise<any> {
    switch (actionType) {
      case 'slack_notify':
        return this.slackNotify(config, payload);
      case 'webhook_call':
        return this.webhookCall(config, payload);
      default:
        throw new Error(`Unknown action type: ${actionType}`);
    }
  }

  // ACTION 1: Slack Notify
  // In production, you'd call the real Slack API here
  // We simulate it — but show exactly how it would work
  private async slackNotify(config: Record<string, any>, payload: Record<string, any>) {
    const message = config.message || 'New event received';
    const channel = config.channel || '#general';

    // Simulate Slack API call (replace with real HTTP call to Slack in production)
    this.logger.log(`[SLACK] Sending to ${channel}: "${message}"`);
    this.logger.log(`[SLACK] Payload preview: ${JSON.stringify(payload).slice(0, 100)}`);

    // Simulate random failure (30% chance) so you can see retry/replay working
    if (config.simulateFailure && Math.random() < 0.3) {
      throw new Error('Slack API rate limit exceeded (simulated)');
    }

    return {
      actionType: 'slack_notify',
      channel,
      message,
      sentAt: new Date().toISOString(),
      success: true,
    };
  }

  // ACTION 2: Webhook Call
  // Calls an external HTTP endpoint with the payload
  // e.g. update a CRM when an order arrives
  private async webhookCall(config: Record<string, any>, payload: Record<string, any>) {
    const url = config.url;
    if (!url) throw new Error('webhook_call action requires a url in config');

    this.logger.log(`[WEBHOOK_CALL] POST to ${url}`);

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: payload, triggeredAt: new Date().toISOString() }),
    });

    if (!response.ok) {
      throw new Error(`webhook_call failed: ${response.status} ${response.statusText}`);
    }

    return {
      actionType: 'webhook_call',
      url,
      statusCode: response.status,
      success: true,
    };
  }
}
