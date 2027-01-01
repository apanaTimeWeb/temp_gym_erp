// RESPONSIBILITY: Feature NestJS module for admin-sales/sales-memberships (strict read-only; zero exports).
// FLOW: AdminSalesModule imports SalesMembershipsModule.

import { Module } from '@nestjs/common';

import { AdminSalesMembershipsQueryController } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-controllers/admin-sales-memberships-query.controller';
import { AdminSalesMembershipsReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-repositories/admin-sales-memberships-read.repository';
import { AdminSalesMembershipsQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-services/admin-sales-memberships-query.service';

/** Autonomous read-only sales memberships directory module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminSalesMembershipsQueryController],
  providers: [
    AdminSalesMembershipsReadRepository,
    AdminSalesMembershipsQueryService,
  ],
})
export class SalesMembershipsModule {}
