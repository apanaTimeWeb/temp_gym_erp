// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-billing/billing-coupons-management (Rule 0A.2).
// FLOW: SuperadminBillingModule imports BillingCouponsManagementModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminBillingCouponsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-controllers/superadmin-billing-coupons-command.controller';
import { SuperadminBillingCouponsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-controllers/superadmin-billing-coupons-query.controller';
import { SuperadminBillingCouponsLifecycleRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-repositories/superadmin-billing-coupons-lifecycle.repository';
import { SuperadminBillingCouponsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-repositories/superadmin-billing-coupons-read.repository';
import { SuperadminBillingCouponsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-repositories/superadmin-billing-coupons-write.repository';
import { SuperadminBillingCouponsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-services/superadmin-billing-coupons-orchestrator.service';
import { SuperadminBillingCouponsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-services/superadmin-billing-coupons-query.service';

/** Autonomous sub-module owning /superadmin/saas-billing/coupons CRUD, status, restore, and redemptions. */
@Module({
  controllers: [SuperadminBillingCouponsQueryController, SuperadminBillingCouponsCommandController],
  providers: [
    SuperadminBillingCouponsReadRepository,
    SuperadminBillingCouponsWriteRepository,
    SuperadminBillingCouponsLifecycleRepository,
    SuperadminBillingCouponsQueryService,
    SuperadminBillingCouponsOrchestratorService,
  ],
})
export class BillingCouponsManagementModule {}
