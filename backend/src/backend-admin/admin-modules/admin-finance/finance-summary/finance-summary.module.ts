// RESPONSIBILITY: Feature NestJS module for admin-finance/finance-summary (strict read-only; zero exports).
// FLOW: AdminFinanceModule imports FinanceSummaryModule.

import { Module } from '@nestjs/common';

import { AdminFinanceSummaryQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-controllers/admin-finance-summary-query.controller';
import { AdminFinanceSummaryBreakdownRepository } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-repositories/admin-finance-summary-breakdown.repository';
import { AdminFinanceSummaryReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-repositories/admin-finance-summary-read.repository';
import { AdminFinanceSummaryQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-services/admin-finance-summary-query.service';

/** Autonomous read-only finance summary module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminFinanceSummaryQueryController],
  providers: [
    AdminFinanceSummaryReadRepository,
    AdminFinanceSummaryBreakdownRepository,
    AdminFinanceSummaryQueryService,
  ],
})
export class FinanceSummaryModule {}
