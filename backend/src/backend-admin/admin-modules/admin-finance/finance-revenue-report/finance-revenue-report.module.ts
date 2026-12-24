// RESPONSIBILITY: Feature NestJS module for admin-finance/finance-revenue-report (strict read-only; zero exports).
// FLOW: AdminFinanceModule imports FinanceRevenueReportModule.

import { Module } from '@nestjs/common';

import { AdminFinanceRevenueReportQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-controllers/admin-finance-revenue-report-query.controller';
import { AdminFinanceRevenueReportBreakdownRepository } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-repositories/admin-finance-revenue-report-breakdown.repository';
import { AdminFinanceRevenueReportReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-repositories/admin-finance-revenue-report-read.repository';
import { AdminFinanceRevenueReportQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-services/admin-finance-revenue-report-query.service';

/** Autonomous read-only revenue report module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminFinanceRevenueReportQueryController],
  providers: [
    AdminFinanceRevenueReportReadRepository,
    AdminFinanceRevenueReportBreakdownRepository,
    AdminFinanceRevenueReportQueryService,
  ],
})
export class FinanceRevenueReportModule {}
