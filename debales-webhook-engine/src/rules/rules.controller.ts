import { Controller, Post, Get, Delete, Body, Param } from '@nestjs/common';
import { RuleEngineService } from './rule-engine.service';

@Controller('tenants/:tenantId/rules')
export class RulesController {
  constructor(private ruleEngine: RuleEngineService) {}

  // POST /tenants/:tenantId/rules — create a new automation rule
  @Post()
  async createRule(@Param('tenantId') tenantId: string, @Body() body: any) {
    return this.ruleEngine.createRule(tenantId, body);
  }

  // GET /tenants/:tenantId/rules — list all rules for this tenant
  @Get()
  async getRules(@Param('tenantId') tenantId: string) {
    return this.ruleEngine.getRules(tenantId);
  }

  // DELETE /tenants/:tenantId/rules/:ruleId
  @Delete(':ruleId')
  async deleteRule(@Param('tenantId') tenantId: string, @Param('ruleId') ruleId: string) {
    return this.ruleEngine.deleteRule(tenantId, ruleId);
  }
}
