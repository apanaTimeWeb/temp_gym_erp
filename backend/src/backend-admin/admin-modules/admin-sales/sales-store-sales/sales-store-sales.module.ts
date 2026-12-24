// RESPONSIBILITY: Feature NestJS module for admin-sales/sales-store-sales (strict read-only; zero exports).
// FLOW: AdminSalesModule imports SalesStoreSalesModule.

import { Module } from '@nestjs/common';

import { AdminSalesStoreSalesQueryController } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-controllers/admin-sales-store-sales-query.controller';
import { AdminSalesStoreSalesReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-repositories/admin-sales-store-sales-read.repository';
import { AdminSalesStoreSalesQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-services/admin-sales-store-sales-query.service';

/** Autonomous read-only sales store-sales module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminSalesStoreSalesQueryController],
  providers: [
    AdminSalesStoreSalesReadRepository,
    AdminSalesStoreSalesQueryService,
  ],
})
export class SalesStoreSalesModule {}
