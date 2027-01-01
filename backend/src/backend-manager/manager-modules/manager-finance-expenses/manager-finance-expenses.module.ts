// RESPONSIBILITY: Tier 3 domain aggregator composing autonomous sub-modules inside manager-finance-expenses (Rules 0A, 0E).
// FLOW: BackendManagerModule imports ManagerFinanceExpensesModule -> mounts completed finance/expense sub-modules.

import { Module } from '@nestjs/common';

import { ExpenseRegisterAndReportingModule } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting.module';
import { FinancePaymentsAndSummaryModule } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary.module';

/** Pure domain aggregator with zero business logic and zero exports. */
@Module({
  imports: [ExpenseRegisterAndReportingModule, FinancePaymentsAndSummaryModule],
})
export class ManagerFinanceExpensesModule {}
