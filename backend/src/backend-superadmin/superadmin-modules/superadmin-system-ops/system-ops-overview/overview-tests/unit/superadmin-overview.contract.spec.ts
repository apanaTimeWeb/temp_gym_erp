// RESPONSIBILITY: Contract tests verifying zero exports, 401 guard, ResponseInterceptor envelope, and PII-free RAG projection (Rules 0A.2, 12, 83, 117).
// FLOW: Jest -> module metadata + controller auth + ResponseInterceptor assertions.

import { type CallHandler, type ExecutionContext } from '@nestjs/common';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-controllers/superadmin-overview-query.controller';
import { SuperadminOverviewUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-exceptions/superadmin-overview.exceptions';
import { createOverviewTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-tests/harness/overview.harness';
import { SystemOpsOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/system-ops-overview.module';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const TEST_ACTOR: AuthenticatedActor = {
  userId: '11111111-1111-4111-8111-111111111111',
  role: UserRole.SUPERADMIN,
  deviceSessionId: '22222222-2222-4222-8222-222222222222',
  permVersion: 1,
};

function makeContext(
  handler: (...args: never[]) => unknown,
  query: Record<string, unknown> = {},
): { ctx: ExecutionContext; setHeader: jest.Mock } {
  const setHeader = jest.fn();
  const ctx = {
    getHandler: () => handler,
    getClass: () => SuperadminOverviewQueryController,
    switchToHttp: () => ({
      getRequest: () => ({ method: 'GET', query }),
      getResponse: () => ({ getHeader: () => undefined, setHeader }),
    }),
  } as unknown as ExecutionContext;
  return { ctx, setHeader };
}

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

  it('wraps GET /summary in canonical ApiSuccess envelope (no statusCode) and emits PII/secret-free RAG markdown', async () => {
    const moduleRef = await createOverviewTestHarness({
      readRepo: {
        pingMasterDatabase: jest.fn().mockResolvedValue(true),
        countPendingJobs: jest.fn().mockResolvedValue(2),
        getBackupSummary: jest.fn().mockResolvedValue({
          last_backup_at: new Date().toISOString(),
          failed_recent: 0,
        }),
        listLatestMigrationStatuses: jest.fn().mockResolvedValue(['SUCCEEDED']),
      },
    });
    const q = moduleRef.get(SuperadminOverviewQueryController);
    const interceptor = new ResponseInterceptor(new Reflector());

    const payload = await q.getSummary(TEST_ACTOR);
    const jsonEnvelope = await firstValueFrom(
      interceptor.intercept(
        makeContext(SuperadminOverviewQueryController.prototype.getSummary).ctx,
        { handle: () => of(payload) } as CallHandler,
      ),
    );
    expect(jsonEnvelope).toMatchObject({
      success: true,
      message: expect.any(String),
      data: {
        infrastructureStatus: expect.any(String),
        pendingJobs: 2,
        lastBackupAt: expect.any(String),
        backupStatus: expect.any(String),
        migrationStatus: expect.any(String),
      },
      requestId: expect.any(String),
    });
    expect(jsonEnvelope).not.toHaveProperty('statusCode');

    const ragCall = makeContext(SuperadminOverviewQueryController.prototype.getSummary, {
      format: 'rag',
    });
    const rag = await firstValueFrom(
      interceptor.intercept(ragCall.ctx, { handle: () => of(payload) } as CallHandler),
    );
    expect(ragCall.setHeader).toHaveBeenCalledWith('content-type', 'text/markdown; charset=utf-8');
    expect(String(rag)).toContain('# System Operations Summary');
    expect(String(rag)).not.toMatch(/last_error|error_summary|password|secret/i);
  });
});
