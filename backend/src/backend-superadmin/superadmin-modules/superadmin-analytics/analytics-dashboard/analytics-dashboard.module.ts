// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-analytics/analytics-dashboard (Rule 0A.2).
// FLOW: SuperadminAnalyticsModule imports AnalyticsDashboardModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminAnalyticsDashboardQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-controllers/superadmin-analytics-dashboard-query.controller';
import { SuperadminAnalyticsDashboardReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-repositories/superadmin-analytics-dashboard-read.repository';
import { SuperadminAnalyticsDashboardQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-services/superadmin-analytics-dashboard-query.service';

/** Autonomous read-only sub-module owning GET /superadmin/analytics. */
@Module({
  controllers: [SuperadminAnalyticsDashboardQueryController],
  providers: [SuperadminAnalyticsDashboardReadRepository, SuperadminAnalyticsDashboardQueryService],
})
export class AnalyticsDashboardModule {}
