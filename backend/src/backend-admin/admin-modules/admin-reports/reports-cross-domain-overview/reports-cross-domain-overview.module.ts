// RESPONSIBILITY: Feature NestJS module for admin-reports/reports-cross-domain-overview (strict read-only; zero exports).
// FLOW: AdminReportsModule imports ReportsCrossDomainOverviewModule.

import { Module } from '@nestjs/common';

import { AdminReportsCrossDomainOverviewQueryController } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-controllers/admin-reports-cross-domain-overview-query.controller';
import { AdminReportsCrossDomainOverviewReadRepository } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-repositories/admin-reports-cross-domain-overview-read.repository';
import { AdminReportsCrossDomainOverviewQueryService } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-services/admin-reports-cross-domain-overview-query.service';

/** Autonomous read-only executive overview module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminReportsCrossDomainOverviewQueryController],
  providers: [
    AdminReportsCrossDomainOverviewReadRepository,
    AdminReportsCrossDomainOverviewQueryService,
  ],
})
export class ReportsCrossDomainOverviewModule {}
