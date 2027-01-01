// RESPONSIBILITY: Standalone NestJS test harness factory for sales-overview (Gate 8).
// FLOW: Jest unit specs -> instantiates controller & query service with mocked context and repos.

import { ManagerSalesOverviewQueryController } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-controllers/manager-sales-overview-query.controller';
import { ManagerSalesOverviewAnalyticsRepository } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-repositories/manager-sales-overview-analytics.repository';
import { ManagerSalesOverviewMembershipsRepository } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-repositories/manager-sales-overview-memberships.repository';
import { ManagerSalesOverviewQueryService } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-services/manager-sales-overview-query.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';

export interface SalesOverviewHarnessDeps {
  tenantContext: jest.Mocked<Pick<TenantContextService, 'getGymId' | 'getBranchId' | 'getRequestId'>>;
  analyticsRepo: jest.Mocked<ManagerSalesOverviewAnalyticsRepository>;
  membershipsRepo: jest.Mocked<ManagerSalesOverviewMembershipsRepository>;
}

/** Instantiates isolated sales-overview controller and query service. */
export function createSalesOverviewTestHarness(deps: SalesOverviewHarnessDeps): {
  queryService: ManagerSalesOverviewQueryService;
  queryController: ManagerSalesOverviewQueryController;
} {
  const queryService = new ManagerSalesOverviewQueryService(
    deps.tenantContext as unknown as TenantContextService,
    deps.analyticsRepo,
    deps.membershipsRepo,
  );
  return {
    queryService,
    queryController: new ManagerSalesOverviewQueryController(queryService),
  };
}
