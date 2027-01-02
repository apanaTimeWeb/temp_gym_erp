// RESPONSIBILITY: Registers controller, query service, and read repository for finance-expenses (Rules 0A.2, 0E).
// FLOW: AdminFinanceModule imports FinanceExpensesModule -> mounts /api/v1/admin/finance/expenses*.

import { Module } from '@nestjs/common';

import { AdminFinanceExpensesCommandController } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-controllers/admin-finance-expenses-command.controller';
import { AdminFinanceExpensesQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-controllers/admin-finance-expenses-query.controller';
import { AdminFinanceExpensesReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-repositories/admin-finance-expenses-read.repository';
import { AdminFinanceExpensesCommandService } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-services/admin-finance-expenses-command.service';
import { AdminFinanceExpensesQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-services/admin-finance-expenses-query.service';

/** Autonomous sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [AdminFinanceExpensesQueryController, AdminFinanceExpensesCommandController],
  providers: [
    AdminFinanceExpensesReadRepository,
    AdminFinanceExpensesQueryService,
    AdminFinanceExpensesCommandService,
  ],
})
export class FinanceExpensesModule {}
