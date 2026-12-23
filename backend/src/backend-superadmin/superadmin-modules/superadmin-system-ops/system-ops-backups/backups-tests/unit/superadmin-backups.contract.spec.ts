// RESPONSIBILITY: Contract tests verifying zero exports on leaf module and 401 guards across all 7 endpoints (Rules 0A.2, 12, 83).
// FLOW: Jest -> module metadata + controller auth assertions.

import { MODULE_METADATA } from '@nestjs/common/constants';

import { SuperadminBackupsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-controllers/superadmin-backups-command.controller';
import { SuperadminBackupsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-controllers/superadmin-backups-query.controller';
import { SuperadminBackupsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-exceptions/superadmin-backups.exceptions';
import { createBackupsTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-tests/harness/backups.harness';
import { BACKUPS_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-tests/harness/backups.seed';
import { SystemOpsBackupsModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/system-ops-backups.module';

import type { Response } from 'express';

describe('SuperadminBackups contract', () => {
  it('declares zero module exports on autonomous leaf module', () => {
    const leafExports = Reflect.getMetadata(MODULE_METADATA.EXPORTS, SystemOpsBackupsModule) as
      unknown[] | undefined;
    expect(leafExports ?? []).toEqual([]);
  });

  it('throws 401 when CurrentUser actor is missing across all 7 endpoints', async () => {
    const moduleRef = await createBackupsTestHarness({ readRepo: {}, writeRepo: {} });
    const q = moduleRef.get(SuperadminBackupsQueryController);
    const c = moduleRef.get(SuperadminBackupsCommandController);
    const res = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    const bid = BACKUPS_SEED_IDS.BACKUP_READY_ID;
    const k = '550e8400-e29b-41d4-a716-446655442710';

    await expect(q.listBackups(undefined, { page: 1, limit: 10, format: 'json' })).rejects.toThrow(
      SuperadminBackupsUnauthenticatedException,
    );
    await expect(q.getHealth(undefined)).rejects.toThrow(SuperadminBackupsUnauthenticatedException);
    await expect(q.getSchedule(undefined)).rejects.toThrow(
      SuperadminBackupsUnauthenticatedException,
    );
    await expect(q.getDownloadUrl(undefined, bid)).rejects.toThrow(
      SuperadminBackupsUnauthenticatedException,
    );
    await expect(
      c.updateSchedule(
        undefined,
        { cronExpression: '0 2 * * *', retentionDays: 30 },
        k,
        undefined,
        res,
      ),
    ).rejects.toThrow(SuperadminBackupsUnauthenticatedException);
    await expect(c.triggerBackup(undefined, k, undefined, res)).rejects.toThrow(
      SuperadminBackupsUnauthenticatedException,
    );
    await expect(c.restoreBackup(undefined, bid, k, undefined, res)).rejects.toThrow(
      SuperadminBackupsUnauthenticatedException,
    );
  });
});
