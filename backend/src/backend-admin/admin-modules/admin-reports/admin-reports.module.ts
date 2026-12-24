// RESPONSIBILITY: Pure domain aggregator composing autonomous admin-reports sub-modules (Rule 0A.2).
// FLOW: BackendAdminModule -> AdminReportsModule -> ReportsCrossDomainOverviewModule (1/1 complete).

import { Module } from '@nestjs/common';

import { ReportsCrossDomainOverviewModule } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/reports-cross-domain-overview.module';

/** Pure aggregator module — zero controllers, services, repositories, or DTOs at domain root. */
@Module({
  imports: [ReportsCrossDomainOverviewModule],
  exports: [ReportsCrossDomainOverviewModule],
})
export class AdminReportsModule {}
