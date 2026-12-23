// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-analytics/analytics-reports-cancellations (Rule 0A.2).
// FLOW: SuperadminAnalyticsModule imports AnalyticsReportsCancellationsModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminAnalyticsReportsCancellationsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-controllers/superadmin-analytics-reports-cancellations-query.controller';
import { SuperadminAnalyticsReportsCancellationsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-repositories/superadmin-analytics-reports-cancellations-read.repository';
import { SuperadminAnalyticsReportsCancellationsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-services/superadmin-analytics-reports-cancellations-query.service';

/** Autonomous read-only sub-module owning GET /superadmin/reports/cancellations. */
@Module({
  controllers: [SuperadminAnalyticsReportsCancellationsQueryController],
  providers: [
    SuperadminAnalyticsReportsCancellationsReadRepository,
    SuperadminAnalyticsReportsCancellationsQueryService,
  ],
})
export class AnalyticsReportsCancellationsModule {}
