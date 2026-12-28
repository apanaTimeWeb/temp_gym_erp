// RESPONSIBILITY: Contract tests verifying zero exports, 401 guards, ResponseInterceptor envelope, and email-free RAG projection (Rules 0A.2, 12, 83, 117).
// FLOW: Jest -> module metadata + controller auth + ResponseInterceptor assertions.

import { type CallHandler, type ExecutionContext } from '@nestjs/common';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminTeamController } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-controllers/superadmin-team.controller';
import { SuperadminTeamUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-exceptions/superadmin-team-management.exceptions';
import { createTeamManagementTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-tests/harness/team-management.harness';
import { buildTeamOverviewSeed } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-tests/harness/team-management.seed';
import { TeamManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/team-management.module';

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
    getClass: () => SuperadminTeamController,
    switchToHttp: () => ({
      getRequest: () => ({ method: 'GET', query }),
      getResponse: () => ({ getHeader: () => undefined, setHeader }),
    }),
  } as unknown as ExecutionContext;
  return { ctx, setHeader };
}

describe('SuperadminTeam contract', () => {
  it('declares zero module exports on autonomous leaf module', () => {
    const leafExports = Reflect.getMetadata(MODULE_METADATA.EXPORTS, TeamManagementModule) as
      unknown[] | undefined;
    expect(leafExports ?? []).toEqual([]);
  });

  it('throws 401 when CurrentUser actor is missing across both endpoints', async () => {
    const moduleRef = await createTeamManagementTestHarness({ readRepo: {}, writeRepo: {} });
    const c = moduleRef.get(SuperadminTeamController);
    const res = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;

    await expect(c.getTeamOverview(undefined)).rejects.toThrow(
      SuperadminTeamUnauthenticatedException,
    );
    await expect(
      c.updateAlerts(
        undefined,
        { preferences: [{ name: 'Backup failure', enabled: false }] },
        '550e8400-e29b-41d4-a716-446655443310',
        undefined,
        res,
      ),
    ).rejects.toThrow(SuperadminTeamUnauthenticatedException);
  });

  it('wraps GET /team in canonical ApiSuccess envelope (no statusCode) and emits email-free RAG markdown', async () => {
    const seed = buildTeamOverviewSeed();
    const moduleRef = await createTeamManagementTestHarness({
      readRepo: { fetchTeamOverview: jest.fn().mockResolvedValue(seed) },
      writeRepo: {},
    });
    const c = moduleRef.get(SuperadminTeamController);
    const interceptor = new ResponseInterceptor(new Reflector());

    const payload = await c.getTeamOverview(TEST_ACTOR);
    const jsonEnvelope = await firstValueFrom(
      interceptor.intercept(
        makeContext(SuperadminTeamController.prototype.getTeamOverview).ctx,
        { handle: () => of(payload) } as CallHandler,
      ),
    );
    expect(jsonEnvelope).toMatchObject({
      success: true,
      message: expect.any(String),
      data: {
        users: expect.any(Array),
        roles: expect.any(Array),
        alerts: expect.any(Array),
      },
      requestId: expect.any(String),
    });
    expect(jsonEnvelope).not.toHaveProperty('statusCode');

    const ragCall = makeContext(SuperadminTeamController.prototype.getTeamOverview, {
      format: 'rag',
    });
    const rag = await firstValueFrom(
      interceptor.intercept(ragCall.ctx, { handle: () => of(payload) } as CallHandler),
    );
    expect(ragCall.setHeader).toHaveBeenCalledWith('content-type', 'text/markdown; charset=utf-8');
    expect(String(rag)).not.toContain('ops@example.com');
    expect(String(rag)).not.toMatch(/password|secret|token/i);
  });
});
