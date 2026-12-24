// RESPONSIBILITY: Feature NestJS module for admin-sales/sales-pending-payments (strict read-only; zero exports).
// FLOW: AdminSalesModule imports SalesPendingPaymentsModule.

import { Module } from '@nestjs/common';

import { AdminSalesPendingPaymentsQueryController } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-controllers/admin-sales-pending-payments-query.controller';
import { AdminSalesPendingPaymentsReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-repositories/admin-sales-pending-payments-read.repository';
import { AdminSalesPendingPaymentsQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-services/admin-sales-pending-payments-query.service';

/** Autonomous read-only sales pending-payments module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminSalesPendingPaymentsQueryController],
  providers: [
    AdminSalesPendingPaymentsReadRepository,
    AdminSalesPendingPaymentsQueryService,
  ],
})
export class SalesPendingPaymentsModule {}
