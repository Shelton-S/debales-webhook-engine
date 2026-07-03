import { Controller, Post, Get, Body } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Tenant } from './tenant.schema';
import { randomBytes } from 'crypto';

@Controller('tenants')
export class TenantsController {
  constructor(@InjectModel(Tenant.name) private tenantModel: Model<Tenant>) {}

  // POST /tenants — create a new tenant (company)
  @Post()
  async createTenant(@Body() body: { name: string }) {
    const tenant = await this.tenantModel.create({
      name: body.name,
      webhookSecret: randomBytes(32).toString('hex'), // auto-generate secret
    });
    return tenant;
  }

  // GET /tenants — list all tenants (admin only in production)
  @Get()
  async listTenants() {
    return this.tenantModel.find();
  }
}
