// RESPONSIBILITY: Regression tests ensuring gym orchestrator never silently skips quota checks or DB readiness failures.
// FLOW: Jest --runInBand -> verifies fail-closed plan downgrade guard and logged readiness warnings.

import { ConflictException, Logger } from '@nestjs/common';

import { SuperadminGymsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-services/superadmin-gyms-orchestrator.service';

import type { SuperadminGymsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/superadmin-gyms-read.repository';
import type { SuperadminGymsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/superadmin-gyms-write.repository';
import type { SuperadminGymsLifecycleService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-services/superadmin-gyms-lifecycle.service';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

function makeService(tenantDbManager: TenantDataSourceManagerService): SuperadminGymsOrchestratorService {
  return new SuperadminGymsOrchestratorService(
    {} as unknown as MasterDataSourceProvider,
    {} as unknown as UnitOfWorkService,
    {} as unknown as IdempotencyService,
    {} as unknown as TenantContextService,
    {} as unknown as SuperadminGymsLifecycleService,
    {} as unknown as SuperadminGymsReadRepository,
    {} as unknown as SuperadminGymsWriteRepository,
    tenantDbManager,
    undefined,
  );
}

describe('SuperadminGymsOrchestratorService DB-check regressions', () => {
  it('fails closed with 409 Conflict instead of skipping quota check when tenant DB is unreachable', async () => {
    const tenantDb = {
      getTenantDataSource: jest.fn().mockRejectedValue(new Error('DB offline')),
    } as unknown as TenantDataSourceManagerService;
    const svc = makeService(tenantDb);
    const masterDs = {
      query: jest.fn().mockResolvedValueOnce([{ member_limit: 50, max_staff: 10, branch_limit: 2 }]),
    };

    const call = (svc as unknown as {
      assertPlanQuotaFitsTenantUsage: (
        ds: { query: (sql: string, params?: unknown[]) => Promise<unknown> },
        gym: { id: string; dbName: string; provisioningStatus: string },
        plan: string,
      ) => Promise<void>;
    }).assertPlanQuotaFitsTenantUsage(
      masterDs,
      { id: 'gym-1', dbName: 'tenant_test', provisioningStatus: 'ACTIVE' },
      'starter',
    );
    await expect(call).rejects.toThrow(ConflictException);
  });

  it('logs a warning and returns false when to_regclass fails in verifyTenantDbReady', async () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const tenantDb = {
      getTenantDataSource: jest.fn().mockResolvedValue({
        query: jest.fn().mockRejectedValue(new Error('timeout')),
      }),
    } as unknown as TenantDataSourceManagerService;
    const svc = makeService(tenantDb);

    const ready = await (svc as unknown as {
      verifyTenantDbReady: (dbName: string) => Promise<boolean>;
    }).verifyTenantDbReady('tenant_broken');

    expect(ready).toBe(false);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Tenant DB branches table check failed'));
    warnSpy.mockRestore();
  });
});
