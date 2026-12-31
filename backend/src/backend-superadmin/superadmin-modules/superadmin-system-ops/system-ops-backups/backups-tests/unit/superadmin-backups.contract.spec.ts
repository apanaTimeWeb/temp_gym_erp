// RESPONSIBILITY: Contract tests verifying zero exports on leaf module and 401 guards across all 7 endpoints (Rules 0A.2, 12, 83).
// FLOW: Jest -> module metadata + controller auth assertions.

import { MODULE_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminBackupsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-controllers/superadmin-backups-command.controller';
import { SuperadminBackupsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-controllers/superadmin-backups-query.controller';
import { SuperadminBackupsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-exceptions/superadmin-backups.exceptions';
import { BACKUPS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-tests/fixtures/superadmin-backups-mock-scenarios';
import { createBackupsTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-tests/harness/backups.harness';
import { BACKUPS_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-tests/harness/backups.seed';
import { SystemOpsBackupsModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/system-ops-backups.module';

import type { ExecutionContext } from '@nestjs/common';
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
    await expect(
      c.restoreBackup(undefined, bid, { confirmationPhrase: 'RESTORE' }, k, undefined, res),
    ).rejects.toThrow(
      SuperadminBackupsUnauthenticatedException,
    );
  });

  it('wraps GET /backups in canonical ApiSuccess with meta and emits PII-free markdown on ?format=rag', async () => {
    const items = BACKUPS_MOCK_SCENARIOS.ACTIVE.items;
    const meta = {
      total: items.length,
      page: 1,
      limit: 10,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    };
    const res = { status: jest.fn(), setHeader: jest.fn(), getHeader: () => undefined };
    const interceptor = new ResponseInterceptor(new Reflector());
    const jsonCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminBackupsQueryController.prototype.listBackups,
    } as unknown as ExecutionContext;
    const envelope = (await firstValueFrom(
      interceptor.intercept(jsonCtx, { handle: () => of({ data: items, meta }) }),
    )) as unknown as Record<string, unknown>;
    expect(envelope.success).toBe(true);
    expect(envelope).not.toHaveProperty('statusCode');
    expect(envelope.data).toEqual(items);
    expect(envelope.meta).toEqual(meta);

    const ragCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: { format: 'rag' } }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminBackupsQueryController.prototype.listBackups,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of({ data: items, meta }) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(String(ragOutput)).not.toContain('awsSecret');
    expect(String(ragOutput)).not.toContain('ownerEmail');
  });
});
