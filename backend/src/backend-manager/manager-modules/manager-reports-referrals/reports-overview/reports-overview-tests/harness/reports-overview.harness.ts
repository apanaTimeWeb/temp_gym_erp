// RESPONSIBILITY: Standalone NestJS test harness factory for reports-overview (Gate 8).
// FLOW: Jest unit specs / offline harness -> instantiates controllers & service with mocked infra.

import { ManagerReportsOverviewCommandController } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-controllers/manager-reports-overview-command.controller';
import { ManagerReportsOverviewQueryController } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-controllers/manager-reports-overview-query.controller';
import { ManagerReportsOverviewFinanceRepository } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-repositories/manager-reports-overview-finance.repository';
import { ManagerReportsOverviewOperationsRepository } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-repositories/manager-reports-overview-operations.repository';
import { ManagerReportsOverviewQueryService } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-services/manager-reports-overview-query.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';

export interface ReportsOverviewHarnessDeps {
  tenantContext: jest.Mocked<Pick<TenantContextService, 'getGymId' | 'getBranchId' | 'getRequestId'>>;
  financeRepo: jest.Mocked<ManagerReportsOverviewFinanceRepository>;
  opsRepo: jest.Mocked<ManagerReportsOverviewOperationsRepository>;
}

/** Instantiates isolated reports-overview controllers and query service. */
export function createReportsOverviewTestHarness(deps: ReportsOverviewHarnessDeps): {
  queryService: ManagerReportsOverviewQueryService;
  queryController: ManagerReportsOverviewQueryController;
  commandController: ManagerReportsOverviewCommandController;
} {
  const queryService = new ManagerReportsOverviewQueryService(
    deps.tenantContext as unknown as TenantContextService,
    deps.financeRepo,
    deps.opsRepo,
  );
  return {
    queryService,
    queryController: new ManagerReportsOverviewQueryController(queryService),
    commandController: new ManagerReportsOverviewCommandController(),
  };
}
