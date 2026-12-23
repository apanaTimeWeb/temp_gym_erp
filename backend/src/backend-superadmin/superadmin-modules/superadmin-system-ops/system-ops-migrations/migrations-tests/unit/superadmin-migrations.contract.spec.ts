// RESPONSIBILITY: Contract tests verifying zero exports on leaf module and 401 guards across both endpoints (Rules 0A.2, 12, 83).
// FLOW: Jest -> module metadata + controller auth assertions.

import { MODULE_METADATA } from '@nestjs/common/constants';

import { SuperadminMigrationsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-controllers/superadmin-migrations-command.controller';
import { SuperadminMigrationsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-controllers/superadmin-migrations-query.controller';
import { SuperadminMigrationsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-exceptions/superadmin-migrations.exceptions';
import { createMigrationsTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-tests/harness/migrations.harness';
import { SystemOpsMigrationsModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/system-ops-migrations.module';

import type { Response } from 'express';

describe('SuperadminMigrations contract', () => {
  it('declares zero module exports on autonomous leaf module', () => {
    const leafExports = Reflect.getMetadata(MODULE_METADATA.EXPORTS, SystemOpsMigrationsModule) as
      unknown[] | undefined;
    expect(leafExports ?? []).toEqual([]);
  });

  it('throws 401 when CurrentUser actor is missing across both endpoints', async () => {
    const moduleRef = await createMigrationsTestHarness({ readRepo: {}, writeRepo: {} });
    const q = moduleRef.get(SuperadminMigrationsQueryController);
    const c = moduleRef.get(SuperadminMigrationsCommandController);
    const res = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    const k = '550e8400-e29b-41d4-a716-446655443110';

    await expect(q.listRuns(undefined, { page: 1, limit: 20, format: 'json' })).rejects.toThrow(
      SuperadminMigrationsUnauthenticatedException,
    );
    await expect(
      c.triggerRollout(undefined, { targetVersion: 'v1.6.0' }, k, undefined, res),
    ).rejects.toThrow(SuperadminMigrationsUnauthenticatedException);
  });
});
