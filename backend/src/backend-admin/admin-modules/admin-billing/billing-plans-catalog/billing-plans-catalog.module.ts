// RESPONSIBILITY: Registers controllers, services, and repositories for billing-plans-catalog (Rules 0A.2, 0E).
// FLOW: AdminBillingModule imports BillingPlansCatalogModule -> mounts /api/v1/admin/plans/*.

import { Module } from '@nestjs/common';

import { AdminBillingPlansCatalogCommandController } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-controllers/admin-billing-plans-catalog-command.controller';
import { AdminBillingPlansCatalogQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-controllers/admin-billing-plans-catalog-query.controller';
import { AdminBillingPlansCatalogReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-repositories/admin-billing-plans-catalog-read.repository';
import { AdminBillingPlansCatalogWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-repositories/admin-billing-plans-catalog-write.repository';
import { AdminBillingPlansCatalogChangeRequestsService } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-services/admin-billing-plans-catalog-change-requests.service';
import { AdminBillingPlansCatalogOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-services/admin-billing-plans-catalog-orchestrator.service';
import { AdminBillingPlansCatalogQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-services/admin-billing-plans-catalog-query.service';

/** Autonomous sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    AdminBillingPlansCatalogQueryController,
    AdminBillingPlansCatalogCommandController,
  ],
  providers: [
    AdminBillingPlansCatalogReadRepository,
    AdminBillingPlansCatalogWriteRepository,
    AdminBillingPlansCatalogQueryService,
    AdminBillingPlansCatalogOrchestratorService,
    AdminBillingPlansCatalogChangeRequestsService,
  ],
})
export class BillingPlansCatalogModule {}
