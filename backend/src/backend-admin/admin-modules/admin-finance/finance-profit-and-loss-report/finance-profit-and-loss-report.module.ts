// RESPONSIBILITY: Feature NestJS module for admin-finance/finance-profit-and-loss-report (strict read-only; zero exports).
// FLOW: AdminFinanceModule imports FinanceProfitAndLossReportModule.

import { Module } from '@nestjs/common';

import { AdminFinanceProfitAndLossReportQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-controllers/admin-finance-profit-and-loss-report-query.controller';
import { AdminFinanceProfitAndLossReportReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-repositories/admin-finance-profit-and-loss-report-read.repository';
import { AdminFinanceProfitAndLossReportQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-services/admin-finance-profit-and-loss-report-query.service';

/** Autonomous read-only P&L report module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminFinanceProfitAndLossReportQueryController],
  providers: [
    AdminFinanceProfitAndLossReportReadRepository,
    AdminFinanceProfitAndLossReportQueryService,
  ],
})
export class FinanceProfitAndLossReportModule {}
