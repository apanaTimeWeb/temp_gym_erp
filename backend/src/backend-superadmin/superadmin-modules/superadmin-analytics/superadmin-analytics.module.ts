// RESPONSIBILITY: Pure Domain Aggregator Module for superadmin-analytics (Domain Quarantine — zero business logic, Rule 0A.2).
// FLOW: BackendSuperadminModule imports SuperadminAnalyticsModule -> mounts dashboard, cancellations, reports-center & reports-health.

import { Module } from '@nestjs/common';

import { AnalyticsDashboardModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/analytics-dashboard.module';
import { AnalyticsReportsCancellationsModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/analytics-reports-cancellations.module';
import { AnalyticsReportsCenterModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/analytics-reports-center.module';
import { AnalyticsReportsHealthModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/analytics-reports-health.module';

/** Pure aggregator module for superadmin-analytics (zero unnecessary exports). */
@Module({
  imports: [
    AnalyticsDashboardModule,
    AnalyticsReportsCancellationsModule,
    AnalyticsReportsCenterModule,
    AnalyticsReportsHealthModule,
  ],
})
export class SuperadminAnalyticsModule {}
