// RESPONSIBILITY: Pure domain aggregator composing autonomous admin-sales sub-modules (Rule 0A.2).
// FLOW: BackendAdminModule -> AdminSalesModule -> active autonomous admin-sales sub-modules.

import { Module } from '@nestjs/common';

import { SalesMembershipGrowthReportModule } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/sales-membership-growth-report.module';
import { SalesMembershipReportModule } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/sales-membership-report.module';
import { SalesMembershipsModule } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/sales-memberships.module';
import { SalesOverviewModule } from '@/backend-admin/admin-modules/admin-sales/sales-overview/sales-overview.module';
import { SalesPendingPaymentsModule } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/sales-pending-payments.module';
import { SalesStoreSalesModule } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/sales-store-sales.module';

/** Pure aggregator module — zero controllers, services, repositories, or DTOs at domain root. */
@Module({
  imports: [
    SalesOverviewModule,
    SalesMembershipGrowthReportModule,
    SalesMembershipReportModule,
    SalesMembershipsModule,
    SalesPendingPaymentsModule,
    SalesStoreSalesModule,
  ],
  exports: [
    SalesOverviewModule,
    SalesMembershipGrowthReportModule,
    SalesMembershipReportModule,
    SalesMembershipsModule,
    SalesPendingPaymentsModule,
    SalesStoreSalesModule,
  ],
})
export class AdminSalesModule {}
