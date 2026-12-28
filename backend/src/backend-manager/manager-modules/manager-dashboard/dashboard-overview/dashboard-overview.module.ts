// RESPONSIBILITY: Registers read-only controller, service, and concern-split repositories for dashboard-overview (Rules 0A.2, 0E, 7).
// FLOW: ManagerDashboardModule imports DashboardOverviewModule -> mounts GET /api/v1/manager/dashboard/stats.

import { Module } from '@nestjs/common';

import { ManagerDashboardOverviewQueryController } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-controllers/manager-dashboard-overview-query.controller';
import { ManagerDashboardOverviewFinanceRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-finance.repository';
import { ManagerDashboardOverviewListsRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-lists.repository';
import { ManagerDashboardOverviewMetricsRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-metrics.repository';
import { ManagerDashboardOverviewQueryService } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-services/manager-dashboard-overview-query.service';

/** Autonomous read-only overview sub-module with zero .forRoot() calls and zero sibling business imports. */
@Module({
  controllers: [ManagerDashboardOverviewQueryController],
  providers: [
    ManagerDashboardOverviewMetricsRepository,
    ManagerDashboardOverviewFinanceRepository,
    ManagerDashboardOverviewListsRepository,
    ManagerDashboardOverviewQueryService,
  ],
})
export class DashboardOverviewModule {}
