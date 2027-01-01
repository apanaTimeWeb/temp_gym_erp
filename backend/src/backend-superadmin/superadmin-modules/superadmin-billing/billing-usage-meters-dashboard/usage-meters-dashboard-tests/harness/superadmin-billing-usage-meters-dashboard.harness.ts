// RESPONSIBILITY: Standalone offline test harness for billing-usage-meters-dashboard (Rule 0I Gate 4).
// FLOW: Unit & Contract specs -> createUsageMetersTestHarness() -> zero live DB/Redis required.

import { SuperadminBillingUsageMetersQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-controllers/superadmin-billing-usage-meters-query.controller';
import { SuperadminBillingUsageMetersQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-services/superadmin-billing-usage-meters-query.service';

import type { SuperadminBillingUsageMetersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-repositories/superadmin-billing-usage-meters-read.repository';

/** Typed mock harness returned for standalone offline unit/contract tests. */
export interface UsageMetersTestHarness {
  readRepo: { listAggregated: jest.Mock };
  queryService: SuperadminBillingUsageMetersQueryService;
  queryController: SuperadminBillingUsageMetersQueryController;
}

/** Builds isolated controller + service with typed Jest mock repository. */
export function createUsageMetersTestHarness(): UsageMetersTestHarness {
  const readRepo = { listAggregated: jest.fn() };
  const queryService = new SuperadminBillingUsageMetersQueryService(
    readRepo as unknown as SuperadminBillingUsageMetersReadRepository,
  );
  return {
    readRepo,
    queryService,
    queryController: new SuperadminBillingUsageMetersQueryController(queryService),
  };
}
