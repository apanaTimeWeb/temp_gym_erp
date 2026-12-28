// RESPONSIBILITY: Contract tests verifying zero exports, 401 guards, ResponseInterceptor envelopes, and error-free RAG projections (Rules 0A.2, 12, 83, 117).
// FLOW: Jest -> module metadata + controller auth + ResponseInterceptor assertions.

import { type CallHandler, type ExecutionContext } from '@nestjs/common';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminMigrationsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-controllers/superadmin-migrations-command.controller';
import { SuperadminMigrationsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-controllers/superadmin-migrations-query.controller';
import { SuperadminMigrationsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-exceptions/superadmin-migrations.exceptions';
import { TenantMigrationRunStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-repositories/platform-tenant-migration-run.entity';
import { createMigrationsTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-tests/harness/migrations.harness';
import { MIGRATIONS_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-tests/harness/migrations.seed';
import { SystemOpsMigrationsModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/system-ops-migrations.module';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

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
    getClass: () => SuperadminMigrationsQueryController,
    switchToHttp: () => ({
      getRequest: () => ({ method: 'GET', query }),
      getResponse: () => ({ getHeader: () => undefined, setHeader }),
    }),
  } as unknown as ExecutionContext;
  return { ctx, setHeader };
}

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

  it('wraps GET listRuns in canonical ApiSuccess envelope (top-level meta, no statusCode) and emits error-free RAG markdown', async () => {
    const moduleRef = await createMigrationsTestHarness({
      readRepo: {
        listRuns: jest.fn().mockResolvedValue({
          items: [
            {
              id: MIGRATIONS_SEED_IDS.RUN_FAILED_ID,
              gym_id: MIGRATIONS_SEED_IDS.GYM_TWO_ID,
              gym_name: 'Pulse Studio',
              from_version: 'v1.4.0',
              to_version: 'v1.5.0',
              status: TenantMigrationRunStatus.FAILED,
              error_summary: 'secret_stack_trace_should_not_appear_in_rag',
              created_at: '2026-12-28T10:00:00.000Z',
              finished_at: '2026-12-28T10:00:05.000Z',
            },
          ],
          total: 1,
        }),
      },
      writeRepo: {},
    });
    const q = moduleRef.get(SuperadminMigrationsQueryController);
    const interceptor = new ResponseInterceptor(new Reflector());

    const payload = await q.listRuns(TEST_ACTOR, { page: 1, limit: 20, format: 'json' });
    const jsonEnvelope = await firstValueFrom(
      interceptor.intercept(
        makeContext(SuperadminMigrationsQueryController.prototype.listRuns).ctx,
        { handle: () => of(payload) } as CallHandler,
      ),
    );
    expect(jsonEnvelope).toMatchObject({
      success: true,
      message: expect.any(String),
      data: expect.any(Array),
      meta: {
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
      requestId: expect.any(String),
    });
    expect(jsonEnvelope).not.toHaveProperty('statusCode');

    const ragCall = makeContext(SuperadminMigrationsQueryController.prototype.listRuns, {
      format: 'rag',
    });
    const rag = await firstValueFrom(
      interceptor.intercept(ragCall.ctx, { handle: () => of(payload) } as CallHandler),
    );
    expect(ragCall.setHeader).toHaveBeenCalledWith('content-type', 'text/markdown; charset=utf-8');
    expect(String(rag)).toContain('# Schema Migration Rollouts');
    expect(String(rag)).not.toContain('secret_stack_trace_should_not_appear_in_rag');
  });
});
