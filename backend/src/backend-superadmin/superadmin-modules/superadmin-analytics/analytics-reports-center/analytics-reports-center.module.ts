// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-analytics/analytics-reports-center (Rule 0A.2).
// FLOW: SuperadminAnalyticsModule imports AnalyticsReportsCenterModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminAnalyticsReportsCenterQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-controllers/superadmin-analytics-reports-center-query.controller';
import { SuperadminAnalyticsReportsCenterReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-repositories/superadmin-analytics-reports-center-read.repository';
import { SuperadminAnalyticsReportsCenterQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-services/superadmin-analytics-reports-center-query.service';

/** Autonomous read-only sub-module owning GET /superadmin/reports/revenue. */
@Module({
  controllers: [SuperadminAnalyticsReportsCenterQueryController],
  providers: [
    SuperadminAnalyticsReportsCenterReadRepository,
    SuperadminAnalyticsReportsCenterQueryService,
  ],
})
export class AnalyticsReportsCenterModule {}
