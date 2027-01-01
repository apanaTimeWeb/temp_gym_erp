// RESPONSIBILITY: Registers controllers, services, and repositories for expense-register-and-reporting (Rules 0A.2, 0E).
// FLOW: ManagerFinanceExpensesModule imports ExpenseRegisterAndReportingModule -> mounts /api/v1/manager/expenses.

import { Module } from '@nestjs/common';

import { ManagerExpenseRegisterAndReportingCommandController } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-controllers/manager-expense-register-and-reporting-command.controller';
import { ManagerExpenseRegisterAndReportingQueryController } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-controllers/manager-expense-register-and-reporting-query.controller';
import { ManagerExpenseRegisterAndReportingReadRepository } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-repositories/manager-expense-register-and-reporting-read.repository';
import { ManagerExpenseRegisterAndReportingWriteRepository } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-repositories/manager-expense-register-and-reporting-write.repository';
import { ManagerExpenseRegisterAndReportingOrchestratorService } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-services/manager-expense-register-and-reporting-orchestrator.service';
import { ManagerExpenseRegisterAndReportingQueryService } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-services/manager-expense-register-and-reporting-query.service';

/** Autonomous expense-register-and-reporting sub-module with zero .forRoot() calls and zero sibling imports. */
@Module({
  controllers: [
    ManagerExpenseRegisterAndReportingQueryController,
    ManagerExpenseRegisterAndReportingCommandController,
  ],
  providers: [
    ManagerExpenseRegisterAndReportingReadRepository,
    ManagerExpenseRegisterAndReportingWriteRepository,
    ManagerExpenseRegisterAndReportingQueryService,
    ManagerExpenseRegisterAndReportingOrchestratorService,
  ],
})
export class ExpenseRegisterAndReportingModule {}
