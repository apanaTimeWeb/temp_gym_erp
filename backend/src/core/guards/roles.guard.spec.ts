// RESPONSIBILITY: Unit tests verifying controller-layer RBAC enforcement with typed UserRole enums (Rules 83 & 101).
// FLOW: AsyncLocalStorage actor + @Roles metadata -> RolesGuard.canActivate() -> allow or ForbiddenException.

import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IS_PUBLIC_METADATA_KEY, ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';
import { RolesGuard } from '@/core/guards/roles.guard';
import { requestContextStorage } from '@/core/middleware/request-context-storage';

import type { RequestExecutionContext } from '@/core/types/tenant-context.types';
import type { ExecutionContext } from '@nestjs/common';

const MOCK_CTX = {
  getHandler: () => ({}),
  getClass: () => ({}),
} as unknown as ExecutionContext;

function makeRequestContext(role?: UserRole): RequestExecutionContext {
  return {
    requestId: '550e8400-e29b-41d4-a716-446655440000',
    traceId: 'a'.repeat(32),
    spanId: 'b'.repeat(16),
    method: 'GET',
    routeTemplate: '/api/v1/test',
    client: { acceptLanguage: 'en' },
    ...(role ? { actor: { userId: 'u-1', role, deviceSessionId: 's-1', permVersion: 1 } } : {}),
  };
}

describe('RolesGuard', () => {
  it('allows public routes without actor context', () => {
    const reflector = new Reflector();
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockImplementation((key: unknown) => key === IS_PUBLIC_METADATA_KEY);
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(MOCK_CTX)).toBe(true);
  });

  it('permits matching UserRole and rejects mismatched role with ForbiddenException', () => {
    const reflector = new Reflector();
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key: unknown) => {
      if (key === IS_PUBLIC_METADATA_KEY) return false;
      if (key === ROLES_METADATA_KEY) return [UserRole.ADMIN, UserRole.SUPERADMIN];
      return undefined;
    });
    const guard = new RolesGuard(reflector);

    expect(
      requestContextStorage.run(makeRequestContext(UserRole.ADMIN), () =>
        guard.canActivate(MOCK_CTX),
      ),
    ).toBe(true);

    expect(() =>
      requestContextStorage.run(makeRequestContext(UserRole.TRAINER), () =>
        guard.canActivate(MOCK_CTX),
      ),
    ).toThrow(ForbiddenException);
  });
});
