// RESPONSIBILITY: Contract tests verifying zero exports on leaf module, 401 guards, ResponseInterceptor JSON envelopes, and secret-free RAG projections (Rules 0A.2, 12, 83, 117).
// FLOW: Jest -> module metadata + controller auth + ResponseInterceptor assertions.

import { type CallHandler, type ExecutionContext } from '@nestjs/common';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminInfrastructureQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-controllers/superadmin-infrastructure-query.controller';
import { SuperadminInfrastructureUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-exceptions/superadmin-infrastructure.exceptions';
import { createInfrastructureTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-tests/harness/infrastructure.harness';
import { SystemOpsInfrastructureModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/system-ops-infrastructure.module';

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
    getClass: () => SuperadminInfrastructureQueryController,
    switchToHttp: () => ({
      getRequest: () => ({ method: 'GET', query }),
      getResponse: () => ({ getHeader: () => undefined, setHeader }),
    }),
  } as unknown as ExecutionContext;
  return { ctx, setHeader };
}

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

  it('wraps all 3 GET endpoints in canonical ApiSuccess envelopes (no statusCode) and emits secret-free RAG markdown', async () => {
    const moduleRef = await createInfrastructureTestHarness({
      readRepo: {
        pingMasterDatabase: jest.fn().mockResolvedValue(true),
        listRecentFailedOutboxEvents: jest.fn().mockResolvedValue([
          {
            event_name: 'SUPERADMIN.BACKUP.TRIGGERED',
            occurred_at: '2026-12-28T10:00:00.000Z',
            status: 'FAILED',
          },
        ]),
      },
      metricsService: {
        getMetricsSnapshot: jest
          .fn()
          .mockResolvedValue(
            'gym_erp_http_requests_total{method="GET",route="/api/v1/superadmin/system-ops/infrastructure",status_code="200"} 5',
          ),
      },
    });
    const q = moduleRef.get(SuperadminInfrastructureQueryController);
    const interceptor = new ResponseInterceptor(new Reflector());

    const nodes = await q.listNodes(TEST_ACTOR, {});
    const nodesJson = await firstValueFrom(
      interceptor.intercept(
        makeContext(SuperadminInfrastructureQueryController.prototype.listNodes).ctx,
        { handle: () => of(nodes) } as CallHandler,
      ),
    );
    expect(nodesJson).toMatchObject({
      success: true,
      message: expect.any(String),
      data: expect.any(Array),
      requestId: expect.any(String),
    });
    expect(nodesJson).not.toHaveProperty('statusCode');

    const uptime = await q.getUptimeHistory(TEST_ACTOR);
    const uptimeJson = await firstValueFrom(
      interceptor.intercept(
        makeContext(SuperadminInfrastructureQueryController.prototype.getUptimeHistory).ctx,
        { handle: () => of(uptime) } as CallHandler,
      ),
    );
    expect(uptimeJson).toMatchObject({
      success: true,
      message: expect.any(String),
      data: [],
      requestId: expect.any(String),
    });
    expect(uptimeJson).not.toHaveProperty('statusCode');

    const health = await q.getApiHealth(TEST_ACTOR);
    const healthJson = await firstValueFrom(
      interceptor.intercept(
        makeContext(SuperadminInfrastructureQueryController.prototype.getApiHealth).ctx,
        { handle: () => of(health) } as CallHandler,
      ),
    );
    expect(healthJson).toMatchObject({
      success: true,
      message: expect.any(String),
      data: {
        summary: expect.any(Object),
        endpoints: expect.any(Array),
        incidents: expect.any(Array),
      },
      requestId: expect.any(String),
    });
    expect(healthJson).not.toHaveProperty('statusCode');

    const nodesRagCall = makeContext(SuperadminInfrastructureQueryController.prototype.listNodes, {
      format: 'rag',
    });
    const nodesRag = await firstValueFrom(
      interceptor.intercept(nodesRagCall.ctx, { handle: () => of(nodes) } as CallHandler),
    );
    expect(nodesRagCall.setHeader).toHaveBeenCalledWith(
      'content-type',
      'text/markdown; charset=utf-8',
    );
    expect(String(nodesRag)).toContain('# Infrastructure Nodes');
    expect(String(nodesRag)).not.toMatch(/postgres:\/\/|redis:\/\/|password|secret/i);

    const uptimeRag = await firstValueFrom(
      interceptor.intercept(
        makeContext(SuperadminInfrastructureQueryController.prototype.getUptimeHistory, {
          format: 'rag',
        }).ctx,
        { handle: () => of(uptime) } as CallHandler,
      ),
    );
    expect(String(uptimeRag)).toContain('# Infrastructure Uptime History');

    const healthRag = await firstValueFrom(
      interceptor.intercept(
        makeContext(SuperadminInfrastructureQueryController.prototype.getApiHealth, {
          format: 'rag',
        }).ctx,
        { handle: () => of(health) } as CallHandler,
      ),
    );
    expect(String(healthRag)).toContain('# Infrastructure API Health');
    expect(String(healthRag)).not.toMatch(/last_error|stack|password|secret/i);
  });
});
