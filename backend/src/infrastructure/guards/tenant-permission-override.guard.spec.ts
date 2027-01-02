// RESPONSIBILITY: Unit tests for TenantPermissionOverrideGuard route-boundary matching, staff/role override precedence, trainer route coverage, and fail-closed DB errors.

import { ForbiddenException, HttpStatus, ServiceUnavailableException } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { TenantPermissionOverrideGuard } from '@/infrastructure/guards/tenant-permission-override.guard';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { ExecutionContext } from '@nestjs/common';

function buildContext(req: {
  method: string;
  originalUrl: string;
  user?: { userId: string; role: UserRole };
}): ExecutionContext {
  return {
    getType: () => 'http',
    switchToHttp: () => ({
      getRequest: () => req,
    }),
  } as unknown as ExecutionContext;
}

describe('TenantPermissionOverrideGuard', () => {
  const gymId = '11111111-1111-4111-8111-111111111111';
  const userId = '22222222-2222-4222-8222-222222222222';

  const makeGuard = (queryFn: jest.Mock): TenantPermissionOverrideGuard => {
    const tenantContext = {
      getGymId: jest.fn(() => gymId),
    } as unknown as TenantContextService;
    const tenantDbManager = {
      getCurrentTenantDataSource: jest.fn().mockResolvedValue({ query: queryFn }),
    } as unknown as TenantDataSourceManagerService;
    return new TenantPermissionOverrideGuard(tenantContext, tenantDbManager);
  };

  it('denies manager request when staff override sets is_allowed=false with ERROR_CATEGORIES.FORBIDDEN', async () => {
    const queryFn = jest.fn().mockResolvedValueOnce([{ is_allowed: false }]);
    const guard = makeGuard(queryFn);
    const ctx = buildContext({
      method: 'DELETE',
      originalUrl: '/api/v1/manager/members/33333333-3333-4333-8333-333333333333',
      user: { userId, role: UserRole.MANAGER },
    });

    let caught: unknown;
    try {
      await guard.canActivate(ctx);
    } catch (err: unknown) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ForbiddenException);
    const body = (caught as ForbiddenException).getResponse() as Record<string, unknown>;
    expect(body['statusCode']).toBe(HttpStatus.FORBIDDEN);
    expect(body['error']).toBe(ERROR_CATEGORIES.FORBIDDEN);
    expect(body['errorCode']).toBe('PERMISSION.OVERRIDE.DENIED');
    expect(queryFn.mock.calls[0]?.[1]).toEqual([gymId, userId, 'members.delete']);
  });

  it('lets staff is_allowed=true override take precedence over role override', async () => {
    const queryFn = jest.fn().mockResolvedValueOnce([{ is_allowed: true }]);
    const guard = makeGuard(queryFn);
    const allowed = await guard.canActivate(
      buildContext({
        method: 'GET',
        originalUrl: '/api/v1/trainer/earnings?page=1',
        user: { userId, role: UserRole.TRAINER },
      }),
    );
    expect(allowed).toBe(true);
    expect(queryFn).toHaveBeenCalledTimes(1);
    expect(queryFn.mock.calls[0]?.[1]).toEqual([gymId, userId, 'finance.view']);
  });

  it('enforces role override on trainer /sessions and /schedule routes without prefix bleed', async () => {
    const queryFn = jest
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ is_allowed: false }]);
    const guard = makeGuard(queryFn);

    await expect(
      guard.canActivate(
        buildContext({
          method: 'POST',
          originalUrl: '/api/v1/trainer/sessions',
          user: { userId, role: UserRole.TRAINER },
        }),
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(queryFn.mock.calls[1]?.[1]).toEqual([gymId, UserRole.TRAINER, 'schedule.manage']);

    queryFn.mockClear();
    const skipped = await guard.canActivate(
      buildContext({
        method: 'GET',
        originalUrl: '/api/v1/manager/plans-unmapped',
        user: { userId, role: UserRole.MANAGER },
      }),
    );
    expect(skipped).toBe(true);
    expect(queryFn).not.toHaveBeenCalled();
  });

  it('fails closed with ServiceUnavailableException on database failure', async () => {
    const queryFn = jest.fn().mockRejectedValueOnce(new Error('pg down'));
    const guard = makeGuard(queryFn);

    let caught: unknown;
    try {
      await guard.canActivate(
        buildContext({
          method: 'GET',
          originalUrl: '/api/v1/trainer/schedule',
          user: { userId, role: UserRole.TRAINER },
        }),
      );
    } catch (err: unknown) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ServiceUnavailableException);
    const body = (caught as ServiceUnavailableException).getResponse() as Record<string, unknown>;
    expect(body['statusCode']).toBe(HttpStatus.SERVICE_UNAVAILABLE);
    expect(body['error']).toBe(ERROR_CATEGORIES.SERVICE_UNAVAILABLE);
    expect(body['errorCode']).toBe('PERMISSION.OVERRIDE.UNAVAILABLE');
  });
});
