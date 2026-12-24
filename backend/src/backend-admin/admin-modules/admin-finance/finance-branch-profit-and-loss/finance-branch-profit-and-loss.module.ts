// RESPONSIBILITY: Feature NestJS module for admin-finance/finance-branch-profit-and-loss (strict read-only; zero exports).
// FLOW: AdminFinanceModule imports FinanceBranchProfitAndLossModule.

import { Module } from '@nestjs/common';

import { AdminFinanceBranchProfitAndLossQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-controllers/admin-finance-branch-profit-and-loss-query.controller';
import { AdminFinanceBranchProfitAndLossReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-repositories/admin-finance-branch-profit-and-loss-read.repository';
import { AdminFinanceBranchProfitAndLossQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-services/admin-finance-branch-profit-and-loss-query.service';

/** Autonomous read-only branch P&L module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminFinanceBranchProfitAndLossQueryController],
  providers: [
    AdminFinanceBranchProfitAndLossReadRepository,
    AdminFinanceBranchProfitAndLossQueryService,
  ],
})
export class FinanceBranchProfitAndLossModule {}
