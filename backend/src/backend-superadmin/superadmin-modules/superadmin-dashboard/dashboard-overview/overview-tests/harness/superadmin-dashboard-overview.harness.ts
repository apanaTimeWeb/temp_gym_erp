// RESPONSIBILITY: Provides standalone offline dependency harness for dashboard-overview tests (Rule 0I Gate 4).
// FLOW: Unit & Contract specs -> createDashboardOverviewTestHarness() -> zero live DB/Redis required.

import { SuperadminDashboardOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-controllers/superadmin-dashboard-overview-query.controller';
import { SuperadminDashboardOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-services/superadmin-dashboard-overview-query.service';

import type { SuperadminDashboardOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-read.repository';
import type { SuperadminDashboardOverviewSeriesRepository } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-series.repository';

/** Typed mock harness returned for standalone offline unit/contract tests. */
export interface DashboardOverviewTestHarness {
  readRepo: {
    getCountsAndMeta: jest.Mock;
    getWindowRevenue: jest.Mock;
    getRecentOnboards: jest.Mock;
  };
  seriesRepo: {
    getRevenueSeries: jest.Mock;
    getGrowthSeries: jest.Mock;
    getTierRevenue: jest.Mock;
    getGeoRevenue: jest.Mock;
  };
  queryService: SuperadminDashboardOverviewQueryService;
  queryController: SuperadminDashboardOverviewQueryController;
}

/** Builds isolated query controller + service with typed Jest mocks. */
export function createDashboardOverviewTestHarness(): DashboardOverviewTestHarness {
  const readRepo = {
    getCountsAndMeta: jest.fn(),
    getWindowRevenue: jest.fn(),
    getRecentOnboards: jest.fn(),
  };
  const seriesRepo = {
    getRevenueSeries: jest.fn(),
    getGrowthSeries: jest.fn(),
    getTierRevenue: jest.fn(),
    getGeoRevenue: jest.fn(),
  };
  const queryService = new SuperadminDashboardOverviewQueryService(
    readRepo as unknown as SuperadminDashboardOverviewReadRepository,
    seriesRepo as unknown as SuperadminDashboardOverviewSeriesRepository,
  );
  return {
    readRepo,
    seriesRepo,
    queryService,
    queryController: new SuperadminDashboardOverviewQueryController(queryService),
  };
}
