// RESPONSIBILITY: Standalone NestJS testing harness factory for dashboard-overview (Gate 8).
// FLOW: Unit tests / offline harness -> builds read-only controller + service with mocked core slots.

import { ManagerDashboardOverviewQueryController } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-controllers/manager-dashboard-overview-query.controller';
import { ManagerDashboardOverviewFinanceRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-finance.repository';
import { ManagerDashboardOverviewListsRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-lists.repository';
import { ManagerDashboardOverviewMetricsRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-metrics.repository';
import { ManagerDashboardOverviewQueryService } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-services/manager-dashboard-overview-query.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

export interface DashboardOverviewHarnessDeps {
  tenantContext: jest.Mocked<Pick<TenantContextService, 'getGymId' | 'getBranchId' | 'getRequestId'>>;
  redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;
  metricsRepo: jest.Mocked<ManagerDashboardOverviewMetricsRepository>;
  financeRepo: jest.Mocked<ManagerDashboardOverviewFinanceRepository>;
  listsRepo: jest.Mocked<ManagerDashboardOverviewListsRepository>;
}

/** Instantiates isolated read-only dashboard overview controller and service. */
export function createDashboardOverviewTestHarness(deps: DashboardOverviewHarnessDeps): {
  queryService: ManagerDashboardOverviewQueryService;
  queryController: ManagerDashboardOverviewQueryController;
} {
  const queryService = new ManagerDashboardOverviewQueryService(
    deps.tenantContext as unknown as TenantContextService,
    deps.redisCache as unknown as RedisCacheService,
    deps.metricsRepo,
    deps.financeRepo,
    deps.listsRepo,
  );
  return {
    queryService,
    queryController: new ManagerDashboardOverviewQueryController(queryService),
  };
}
