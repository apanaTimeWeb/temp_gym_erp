// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-dashboard/dashboard-overview (Rule 0A.2).
// FLOW: SuperadminDashboardModule imports DashboardOverviewModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminDashboardOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-controllers/superadmin-dashboard-overview-query.controller';
import { SuperadminDashboardOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-read.repository';
import { SuperadminDashboardOverviewSeriesRepository } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-series.repository';
import { SuperadminDashboardOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-services/superadmin-dashboard-overview-query.service';

/** Autonomous read-only sub-module owning /superadmin/dashboard and /superadmin/dashboard/metrics. */
@Module({
  controllers: [SuperadminDashboardOverviewQueryController],
  providers: [
    SuperadminDashboardOverviewReadRepository,
    SuperadminDashboardOverviewSeriesRepository,
    SuperadminDashboardOverviewQueryService,
  ],
})
export class DashboardOverviewModule {}
