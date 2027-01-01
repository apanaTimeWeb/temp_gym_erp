// RESPONSIBILITY: Standalone NestJS test harness factory for finance-payments-and-summary (Gate 8).
// FLOW: Jest unit specs / offline harness -> instantiates controllers + service with mocked infra.

import { ManagerFinancePaymentsAndSummaryCommandController } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-controllers/manager-finance-payments-and-summary-command.controller';
import { ManagerFinancePaymentsAndSummaryQueryController } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-controllers/manager-finance-payments-and-summary-query.controller';
import { ManagerFinancePaymentsAndSummaryPaymentsRepository } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-repositories/manager-finance-payments-and-summary-payments.repository';
import { ManagerFinancePaymentsAndSummarySummaryRepository } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-repositories/manager-finance-payments-and-summary-summary.repository';
import { ManagerFinancePaymentsAndSummaryQueryService } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-services/manager-finance-payments-and-summary-query.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';

export interface FinancePaymentsHarnessDeps {
  tenantContext: jest.Mocked<Pick<TenantContextService, 'getGymId' | 'getBranchId' | 'getRequestId'>>;
  paymentsRepo: jest.Mocked<ManagerFinancePaymentsAndSummaryPaymentsRepository>;
  summaryRepo: jest.Mocked<ManagerFinancePaymentsAndSummarySummaryRepository>;
}

/** Instantiates isolated finance query/command controllers and service. */
export function createFinancePaymentsTestHarness(deps: FinancePaymentsHarnessDeps): {
  queryService: ManagerFinancePaymentsAndSummaryQueryService;
  queryController: ManagerFinancePaymentsAndSummaryQueryController;
  commandController: ManagerFinancePaymentsAndSummaryCommandController;
} {
  const queryService = new ManagerFinancePaymentsAndSummaryQueryService(
    deps.tenantContext as unknown as TenantContextService,
    deps.paymentsRepo,
    deps.summaryRepo,
  );
  return {
    queryService,
    queryController: new ManagerFinancePaymentsAndSummaryQueryController(queryService),
    commandController: new ManagerFinancePaymentsAndSummaryCommandController(),
  };
}
