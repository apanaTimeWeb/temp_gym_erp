// RESPONSIBILITY: Registers controllers, services, and repositories for billing-coupons-management (Rules 0A.2, 0E).
// FLOW: AdminBillingModule imports BillingCouponsManagementModule -> mounts /api/v1/admin/coupons*.

import { Module } from '@nestjs/common';

import { AdminBillingCouponsManagementCommandController } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-controllers/admin-billing-coupons-management-command.controller';
import { AdminBillingCouponsManagementQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-controllers/admin-billing-coupons-management-query.controller';
import { AdminBillingCouponsManagementReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/admin-billing-coupons-management-read.repository';
import { AdminBillingCouponsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/admin-billing-coupons-management-write.repository';
import { AdminBillingCouponsManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-services/admin-billing-coupons-management-orchestrator.service';
import { AdminBillingCouponsManagementQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-services/admin-billing-coupons-management-query.service';

/** Autonomous sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    AdminBillingCouponsManagementQueryController,
    AdminBillingCouponsManagementCommandController,
  ],
  providers: [
    AdminBillingCouponsManagementReadRepository,
    AdminBillingCouponsManagementWriteRepository,
    AdminBillingCouponsManagementQueryService,
    AdminBillingCouponsManagementOrchestratorService,
  ],
})
export class BillingCouponsManagementModule {}
