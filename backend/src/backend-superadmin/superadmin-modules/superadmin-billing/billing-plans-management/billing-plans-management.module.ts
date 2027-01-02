// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-billing/billing-plans-management (Rule 0A.2).
// FLOW: SuperadminBillingModule imports BillingPlansManagementModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminBillingPlansCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-controllers/superadmin-billing-plans-command.controller';
import { SuperadminBillingPlansQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-controllers/superadmin-billing-plans-query.controller';
import { SuperadminBillingPlansLifecycleRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-repositories/superadmin-billing-plans-lifecycle.repository';
import { SuperadminBillingPlansReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-repositories/superadmin-billing-plans-read.repository';
import { SuperadminBillingPlansWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-repositories/superadmin-billing-plans-write.repository';
import { SuperadminBillingPlanUpgradesService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-services/superadmin-billing-plan-upgrades.service';
import { SuperadminBillingPlansOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-services/superadmin-billing-plans-orchestrator.service';
import { SuperadminBillingPlansQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-services/superadmin-billing-plans-query.service';

/** Autonomous sub-module owning /superadmin/saas-billing/plans catalog, archive, and business controls. */
@Module({
  controllers: [SuperadminBillingPlansQueryController, SuperadminBillingPlansCommandController],
  providers: [
    SuperadminBillingPlansReadRepository,
    SuperadminBillingPlansWriteRepository,
    SuperadminBillingPlansLifecycleRepository,
    SuperadminBillingPlansQueryService,
    SuperadminBillingPlansOrchestratorService,
    SuperadminBillingPlanUpgradesService,
  ],
})
export class BillingPlansManagementModule {}
