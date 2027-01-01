// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-billing/billing-usage-meters-dashboard (Rule 0A.2).
// FLOW: SuperadminBillingModule imports BillingUsageMetersDashboardModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminBillingUsageMetersQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-controllers/superadmin-billing-usage-meters-query.controller';
import { SuperadminBillingUsageMetersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-repositories/superadmin-billing-usage-meters-read.repository';
import { SuperadminBillingUsageMetersQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-services/superadmin-billing-usage-meters-query.service';

/** Read-only autonomous sub-module owning GET /superadmin/usage-meters and platform_usage_meters. */
@Module({
  controllers: [SuperadminBillingUsageMetersQueryController],
  providers: [SuperadminBillingUsageMetersReadRepository, SuperadminBillingUsageMetersQueryService],
})
export class BillingUsageMetersDashboardModule {}
