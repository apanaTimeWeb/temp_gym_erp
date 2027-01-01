// RESPONSIBILITY: Feature NestJS module for admin-sales/sales-membership-growth-report (strict read-only; zero exports).
// FLOW: AdminSalesModule imports SalesMembershipGrowthReportModule.

import { Module } from '@nestjs/common';

import { AdminSalesMembershipGrowthReportQueryController } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-controllers/admin-sales-membership-growth-report-query.controller';
import { AdminSalesMembershipGrowthReportReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-repositories/admin-sales-membership-growth-report-read.repository';
import { AdminSalesMembershipGrowthReportQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-services/admin-sales-membership-growth-report-query.service';

/** Autonomous read-only sales membership growth report module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminSalesMembershipGrowthReportQueryController],
  providers: [
    AdminSalesMembershipGrowthReportReadRepository,
    AdminSalesMembershipGrowthReportQueryService,
  ],
})
export class SalesMembershipGrowthReportModule {}
