// RESPONSIBILITY: Autonomous NestJS module registering read-only sales-overview controller, service, and concern-split repos (Rules 0A.2, 0E).
// FLOW: ManagerSalesBillingModule imports SalesOverviewModule -> mounts /api/v1/manager/sales/*.

import { Module } from '@nestjs/common';

import { ManagerSalesOverviewQueryController } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-controllers/manager-sales-overview-query.controller';
import { ManagerSalesOverviewAnalyticsRepository } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-repositories/manager-sales-overview-analytics.repository';
import { ManagerSalesOverviewMembershipsRepository } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-repositories/manager-sales-overview-memberships.repository';
import { ManagerSalesOverviewQueryService } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-services/manager-sales-overview-query.service';

/** Read-only autonomous sales-overview sub-module with zero .forRoot() calls and zero sibling imports. */
@Module({
  controllers: [ManagerSalesOverviewQueryController],
  providers: [
    ManagerSalesOverviewAnalyticsRepository,
    ManagerSalesOverviewMembershipsRepository,
    ManagerSalesOverviewQueryService,
  ],
})
export class SalesOverviewModule {}
