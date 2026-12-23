// RESPONSIBILITY: Contract tests verifying zero exports on leaf module and 401 guard on GET /summary (Rules 0A.2, 12, 83).
// FLOW: Jest -> module metadata + controller auth assertion.

import { MODULE_METADATA } from '@nestjs/common/constants';

import { SuperadminOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-controllers/superadmin-overview-query.controller';
import { SuperadminOverviewUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-exceptions/superadmin-overview.exceptions';
import { createOverviewTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-tests/harness/overview.harness';
import { SystemOpsOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/system-ops-overview.module';

describe('SuperadminOverview contract', () => {
  it('declares zero module exports on autonomous leaf module', () => {
    const leafExports = Reflect.getMetadata(MODULE_METADATA.EXPORTS, SystemOpsOverviewModule) as
      unknown[] | undefined;
    expect(leafExports ?? []).toEqual([]);
  });

  it('throws 401 when CurrentUser actor is missing on GET /summary', async () => {
    const moduleRef = await createOverviewTestHarness({ readRepo: {} });
    const q = moduleRef.get(SuperadminOverviewQueryController);
    await expect(q.getSummary(undefined)).rejects.toThrow(
      SuperadminOverviewUnauthenticatedException,
    );
  });
});
