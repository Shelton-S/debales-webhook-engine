import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Rule } from './rule.schema';

@Injectable()
export class RuleEngineService {
  constructor(
    @InjectModel(Rule.name) private ruleModel: Model<Rule>,
  ) {}

  // Find all rules for a tenant that match this event
  async findMatchingRules(tenantId: string, source: string, eventType: string, payload: Record<string, any>): Promise<Rule[]> {
    // First, find rules that match the source + eventType
    const candidates = await this.ruleModel.find({
      tenantId: new Types.ObjectId(tenantId),
      source,
      eventType,
      isActive: true,
    });

    // Then filter by conditions (checking payload values)
    return candidates.filter(rule => this.evaluateConditions(rule.conditions, payload));
  }

  // Check if ALL conditions on a rule pass for this payload
  // Think of it like: "does this Shopify order actually match our rule?"
  private evaluateConditions(conditions: Rule['conditions'], payload: Record<string, any>): boolean {
    if (!conditions || conditions.length === 0) return true; // no conditions = always matches

    return conditions.every(condition => {
      const payloadValue = this.getNestedValue(payload, condition.field);

      switch (condition.operator) {
        case 'eq':       return payloadValue == condition.value;
        case 'neq':      return payloadValue != condition.value;
        case 'gt':       return Number(payloadValue) > Number(condition.value);
        case 'lt':       return Number(payloadValue) < Number(condition.value);
        case 'gte':      return Number(payloadValue) >= Number(condition.value);
        case 'lte':      return Number(payloadValue) <= Number(condition.value);
        case 'contains': return String(payloadValue).includes(String(condition.value));
        default:         return false;
      }
    });
  }

  // Get a deeply nested value from payload using dot notation
  // e.g. field = "customer.address.city" -> payload.customer.address.city
  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  // CRUD for rules
  async createRule(tenantId: string, dto: Partial<Rule>) {
    return this.ruleModel.create({ ...dto, tenantId: new Types.ObjectId(tenantId) });
  }

  async getRules(tenantId: string) {
    return this.ruleModel.find({ tenantId: new Types.ObjectId(tenantId) });
  }

  async deleteRule(tenantId: string, ruleId: string) {
    return this.ruleModel.findOneAndDelete({
      _id: new Types.ObjectId(ruleId),
      tenantId: new Types.ObjectId(tenantId), // IMPORTANT: tenantId check = isolation
    });
  }
}
