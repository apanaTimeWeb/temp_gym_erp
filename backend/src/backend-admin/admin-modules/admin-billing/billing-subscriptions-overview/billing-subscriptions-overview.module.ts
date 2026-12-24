// RESPONSIBILITY: Registers query/command controllers, services, and split repositories for billing-subscriptions-overview.
// FLOW: AdminBillingModule imports BillingSubscriptionsOverviewModule -> mounts fetchSubscription, fetchKPIs, toggleAutoRenew.

import { Module } from '@nestjs/common';

import { AdminBillingSubscriptionsOverviewCommandController } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-controllers/admin-billing-subscriptions-overview-command.controller';
import { AdminBillingSubscriptionsOverviewQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-controllers/admin-billing-subscriptions-overview-query.controller';
import { AdminBillingSubscriptionsOverviewReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-repositories/admin-billing-subscriptions-overview-read.repository';
import { AdminBillingSubscriptionsOverviewWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-repositories/admin-billing-subscriptions-overview-write.repository';
import { AdminBillingSubscriptionsOverviewOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-services/admin-billing-subscriptions-overview-orchestrator.service';
import { AdminBillingSubscriptionsOverviewQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-services/admin-billing-subscriptions-overview-query.service';

/** Autonomous sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [
    AdminBillingSubscriptionsOverviewQueryController,
    AdminBillingSubscriptionsOverviewCommandController,
  ],
  providers: [
    AdminBillingSubscriptionsOverviewReadRepository,
    AdminBillingSubscriptionsOverviewWriteRepository,
    AdminBillingSubscriptionsOverviewQueryService,
    AdminBillingSubscriptionsOverviewOrchestratorService,
  ],
})
export class BillingSubscriptionsOverviewModule {}
