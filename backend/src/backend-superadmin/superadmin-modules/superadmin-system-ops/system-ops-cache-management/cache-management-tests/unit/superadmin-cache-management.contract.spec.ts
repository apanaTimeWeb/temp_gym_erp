// RESPONSIBILITY: Contract tests verifying zero exports on leaf module and 401 guards across all 4 endpoints (Rules 0A.2, 12, 83).
// FLOW: Jest -> module metadata + controller auth assertions.

import { MODULE_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminCacheManagementCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-controllers/superadmin-cache-management-command.controller';
import { SuperadminCacheManagementQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-controllers/superadmin-cache-management-query.controller';
import { SuperadminCacheUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-exceptions/superadmin-cache-management.exceptions';
import { CACHE_MANAGEMENT_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-tests/fixtures/superadmin-cache-management-mock-scenarios';
import { createCacheManagementTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-tests/harness/cache-management.harness';
import { CACHE_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-tests/harness/cache-management.seed';
import { SystemOpsCacheManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/system-ops-cache-management.module';

import type { ExecutionContext } from '@nestjs/common';
import type { Response } from 'express';

describe('SuperadminCacheManagement contract', () => {
  it('declares zero module exports on autonomous leaf module', () => {
    const leafExports = Reflect.getMetadata(
      MODULE_METADATA.EXPORTS,
      SystemOpsCacheManagementModule,
    ) as unknown[] | undefined;
    expect(leafExports ?? []).toEqual([]);
  });

  it('throws 401 when CurrentUser actor is missing across all 4 endpoints', async () => {
    const moduleRef = await createCacheManagementTestHarness({ readRepo: {}, writeRepo: {} });
    const q = moduleRef.get(SuperadminCacheManagementQueryController);
    const c = moduleRef.get(SuperadminCacheManagementCommandController);
    const res = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    const k = '550e8400-e29b-41d4-a716-446655442810';

    await expect(q.getRedisTelemetry(undefined)).rejects.toThrow(
      SuperadminCacheUnauthenticatedException,
    );
    await expect(q.listTenants(undefined)).rejects.toThrow(SuperadminCacheUnauthenticatedException);
    await expect(c.flushGlobalCache(undefined, k, undefined, res)).rejects.toThrow(
      SuperadminCacheUnauthenticatedException,
    );
    await expect(
      c.flushTenantCache(undefined, { tenantIds: [CACHE_SEED_IDS.GYM_ONE_ID] }, k, undefined, res),
    ).rejects.toThrow(SuperadminCacheUnauthenticatedException);
  });

  it('wraps GET /infrastructure/redis in canonical ApiSuccess and emits secret-free markdown on ?format=rag', async () => {
    const sample = CACHE_MANAGEMENT_MOCK_SCENARIOS.ACTIVE.telemetry;
    const res = { status: jest.fn(), setHeader: jest.fn(), getHeader: () => undefined };
    const interceptor = new ResponseInterceptor(new Reflector());
    const jsonCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminCacheManagementQueryController.prototype.getRedisTelemetry,
    } as unknown as ExecutionContext;
    const envelope = (await firstValueFrom(
      interceptor.intercept(jsonCtx, { handle: () => of(sample) }),
    )) as unknown as Record<string, unknown>;
    expect(envelope.success).toBe(true);
    expect(envelope).not.toHaveProperty('statusCode');
    expect(envelope.data).toEqual(sample);

    const ragCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: { format: 'rag' } }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminCacheManagementQueryController.prototype.getRedisTelemetry,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(String(ragOutput)).not.toContain('redisPassword');
    expect(String(ragOutput)).not.toContain('REDIS_URL');
  });
});
