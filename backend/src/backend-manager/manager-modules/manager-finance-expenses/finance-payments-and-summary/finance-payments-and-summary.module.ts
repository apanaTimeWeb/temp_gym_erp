// RESPONSIBILITY: Registers controllers, service, and concern-split repositories for finance-payments-and-summary (Rules 0A.2, 0E).
// FLOW: ManagerFinanceExpensesModule imports FinancePaymentsAndSummaryModule -> mounts /api/v1/manager/finance/*.

import { Module } from '@nestjs/common';

import { ManagerFinancePaymentsAndSummaryCommandController } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-controllers/manager-finance-payments-and-summary-command.controller';
import { ManagerFinancePaymentsAndSummaryQueryController } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-controllers/manager-finance-payments-and-summary-query.controller';
import { ManagerFinancePaymentsAndSummaryPaymentsRepository } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-repositories/manager-finance-payments-and-summary-payments.repository';
import { ManagerFinancePaymentsAndSummarySummaryRepository } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-repositories/manager-finance-payments-and-summary-summary.repository';
import { ManagerFinancePaymentsAndSummaryQueryService } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-services/manager-finance-payments-and-summary-query.service';

/** Autonomous finance-payments-and-summary sub-module with zero .forRoot() calls and zero sibling imports. */
@Module({
  controllers: [
    ManagerFinancePaymentsAndSummaryQueryController,
    ManagerFinancePaymentsAndSummaryCommandController,
  ],
  providers: [
    ManagerFinancePaymentsAndSummaryPaymentsRepository,
    ManagerFinancePaymentsAndSummarySummaryRepository,
    ManagerFinancePaymentsAndSummaryQueryService,
  ],
})
export class FinancePaymentsAndSummaryModule {}
