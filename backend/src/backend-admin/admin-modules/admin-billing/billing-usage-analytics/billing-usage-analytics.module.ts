// RESPONSIBILITY: Registers query/command controllers, services, and split repositories for billing-usage-analytics.
// FLOW: AdminBillingModule imports BillingUsageAnalyticsModule -> mounts GET /api/v1/admin/usage & POST /upgrade-request.

import { Module } from '@nestjs/common';

import { AdminBillingUsageAnalyticsCommandController } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-controllers/admin-billing-usage-analytics-command.controller';
import { AdminBillingUsageAnalyticsQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-controllers/admin-billing-usage-analytics-query.controller';
import { AdminBillingUsageAnalyticsReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-repositories/admin-billing-usage-analytics-read.repository';
import { AdminBillingUsageAnalyticsWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-repositories/admin-billing-usage-analytics-write.repository';
import { AdminBillingUsageAnalyticsOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-services/admin-billing-usage-analytics-orchestrator.service';
import { AdminBillingUsageAnalyticsQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-services/admin-billing-usage-analytics-query.service';

/** Autonomous sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [
    AdminBillingUsageAnalyticsQueryController,
    AdminBillingUsageAnalyticsCommandController,
  ],
  providers: [
    AdminBillingUsageAnalyticsReadRepository,
    AdminBillingUsageAnalyticsWriteRepository,
    AdminBillingUsageAnalyticsQueryService,
    AdminBillingUsageAnalyticsOrchestratorService,
  ],
})
export class BillingUsageAnalyticsModule {}
