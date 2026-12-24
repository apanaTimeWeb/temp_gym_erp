// RESPONSIBILITY: Registers query controller, query service, and split read repositories for sales-overview (Rules 0A.2, 0E).
// FLOW: AdminSalesModule imports SalesOverviewModule -> mounts GET /api/v1/admin/sales/{overview,referral-sources}.

import { Module } from '@nestjs/common';

import { AdminSalesOverviewQueryController } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-controllers/admin-sales-overview-query.controller';
import { AdminSalesOverviewReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-repositories/admin-sales-overview-read.repository';
import { AdminSalesOverviewReferralRepository } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-repositories/admin-sales-overview-referral.repository';
import { AdminSalesOverviewQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-services/admin-sales-overview-query.service';

/** Autonomous read-only sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [AdminSalesOverviewQueryController],
  providers: [
    AdminSalesOverviewReadRepository,
    AdminSalesOverviewReferralRepository,
    AdminSalesOverviewQueryService,
  ],
})
export class SalesOverviewModule {}
