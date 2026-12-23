// RESPONSIBILITY: Contract tests verifying zero exports on leaf module and 401 guards across all 3 endpoints (Rules 0A.2, 12, 83).
// FLOW: Jest -> module metadata + controller auth assertions.

import { MODULE_METADATA } from '@nestjs/common/constants';

import { SuperadminInfrastructureQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-controllers/superadmin-infrastructure-query.controller';
import { SuperadminInfrastructureUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-exceptions/superadmin-infrastructure.exceptions';
import { createInfrastructureTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-tests/harness/infrastructure.harness';
import { SystemOpsInfrastructureModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/system-ops-infrastructure.module';

describe('SuperadminInfrastructure contract', () => {
  it('declares zero module exports on autonomous leaf module', () => {
    const leafExports = Reflect.getMetadata(
      MODULE_METADATA.EXPORTS,
      SystemOpsInfrastructureModule,
    ) as unknown[] | undefined;
    expect(leafExports ?? []).toEqual([]);
  });

  it('throws 401 when CurrentUser actor is missing across all 3 endpoints', async () => {
    const moduleRef = await createInfrastructureTestHarness({ readRepo: {} });
    const q = moduleRef.get(SuperadminInfrastructureQueryController);

    await expect(q.listNodes(undefined, {})).rejects.toThrow(
      SuperadminInfrastructureUnauthenticatedException,
    );
    await expect(q.getUptimeHistory(undefined)).rejects.toThrow(
      SuperadminInfrastructureUnauthenticatedException,
    );
    await expect(q.getApiHealth(undefined)).rejects.toThrow(
      SuperadminInfrastructureUnauthenticatedException,
    );
  });
});
