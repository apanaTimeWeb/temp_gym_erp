// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-analytics/analytics-reports-health (Rule 0A.2).
// FLOW: SuperadminAnalyticsModule imports AnalyticsReportsHealthModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminAnalyticsReportsHealthQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-controllers/superadmin-analytics-reports-health-query.controller';
import { SuperadminAnalyticsReportsHealthReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-repositories/superadmin-analytics-reports-health-read.repository';
import { SuperadminAnalyticsReportsHealthQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-services/superadmin-analytics-reports-health-query.service';

/** Autonomous read-only sub-module owning GET /superadmin/reports/health. */
@Module({
  controllers: [SuperadminAnalyticsReportsHealthQueryController],
  providers: [
    SuperadminAnalyticsReportsHealthReadRepository,
    SuperadminAnalyticsReportsHealthQueryService,
  ],
})
export class AnalyticsReportsHealthModule {}
