// RESPONSIBILITY: Feature NestJS module for admin-sales/sales-membership-report (strict read-only; zero exports).
// FLOW: AdminSalesModule imports SalesMembershipReportModule.

import { Module } from '@nestjs/common';

import { AdminSalesMembershipReportQueryController } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-controllers/admin-sales-membership-report-query.controller';
import { AdminSalesMembershipReportReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-repositories/admin-sales-membership-report-read.repository';
import { AdminSalesMembershipReportQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-services/admin-sales-membership-report-query.service';

/** Autonomous read-only sales membership report module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminSalesMembershipReportQueryController],
  providers: [
    AdminSalesMembershipReportReadRepository,
    AdminSalesMembershipReportQueryService,
  ],
})
export class SalesMembershipReportModule {}
