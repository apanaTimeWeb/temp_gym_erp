// RESPONSIBILITY: Pure Domain Aggregator Module for superadmin-billing (Domain Quarantine — zero business logic, Rule 0A.2).
// FLOW: BackendSuperadminModule imports SuperadminBillingModule -> mounts coupons, invoices, plans & usage meters (4/4 complete).

import { Module } from '@nestjs/common';

import { BillingCouponsManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/billing-coupons-management.module';
import { BillingInvoicesManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/billing-invoices-management.module';
import { BillingPlansManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/billing-plans-management.module';
import { BillingUsageMetersDashboardModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/billing-usage-meters-dashboard.module';

/** Pure aggregator module for superadmin-billing (zero unnecessary exports). */
@Module({
  imports: [
    BillingCouponsManagementModule,
    BillingInvoicesManagementModule,
    BillingPlansManagementModule,
    BillingUsageMetersDashboardModule,
  ],
})
export class SuperadminBillingModule {}
