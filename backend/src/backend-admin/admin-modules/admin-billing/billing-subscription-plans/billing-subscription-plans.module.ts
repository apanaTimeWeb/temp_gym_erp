// RESPONSIBILITY: Registers query/command controllers, services, and MASTER_DB repositories for billing-subscription-plans.
// FLOW: AdminBillingModule imports BillingSubscriptionPlansModule -> mounts GET fetchPlans & POST upgradePlan.

import { Module } from '@nestjs/common';

import { AdminBillingSubscriptionPlansCommandController } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-controllers/admin-billing-subscription-plans-command.controller';
import { AdminBillingSubscriptionPlansQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-controllers/admin-billing-subscription-plans-query.controller';
import { AdminBillingSubscriptionPlansReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-repositories/admin-billing-subscription-plans-read.repository';
import { AdminBillingSubscriptionPlansWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-repositories/admin-billing-subscription-plans-write.repository';
import { AdminBillingSubscriptionPlansOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-services/admin-billing-subscription-plans-orchestrator.service';
import { AdminBillingSubscriptionPlansQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-services/admin-billing-subscription-plans-query.service';

/** Autonomous sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [
    AdminBillingSubscriptionPlansQueryController,
    AdminBillingSubscriptionPlansCommandController,
  ],
  providers: [
    AdminBillingSubscriptionPlansReadRepository,
    AdminBillingSubscriptionPlansWriteRepository,
    AdminBillingSubscriptionPlansQueryService,
    AdminBillingSubscriptionPlansOrchestratorService,
  ],
})
export class BillingSubscriptionPlansModule {}
