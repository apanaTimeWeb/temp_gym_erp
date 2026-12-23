// RESPONSIBILITY: Unit tests for AuthLogoutOrchestratorService verifying signed-JWT revocation & safe no-op fallback (Rules 52, 101).
// FLOW: Isolated harness -> AuthLogoutOrchestratorService -> verifies WriteRepo revocation and data: null envelope.

import { HttpStatus } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import { AuthLogoutOrchestratorService } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-services/auth-logout-orchestrator.service';
import {
  TEST_LOGOUT_CONFIG,
  createAuthLogoutTestHarness,
} from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-tests/harness/auth-logout.harness';

describe('AuthLogoutOrchestratorService', () => {
  const jwt = new JwtService();

  it('verifies bearer JWT signature (even expired) and revokes matching device session atomically', async () => {
    const accessToken = await jwt.signAsync(
      {
        sub: '550e8400-e29b-41d4-a716-446655440110',
        deviceSessionId: '550e8400-e29b-41d4-a716-446655440211',
        role: UserRole.ADMIN,
        gymId: '550e8400-e29b-41d4-a716-446655440120',
      },
      { secret: TEST_LOGOUT_CONFIG.JWT_ACCESS_SECRET, expiresIn: -60 },
    );
    const revokeSession = jest.fn().mockResolvedValue(true);

    const moduleRef = await createAuthLogoutTestHarness({ writeRepo: { revokeSession } });
    const service = moduleRef.get(AuthLogoutOrchestratorService);

    const result = await service.logout({
      authorizationHeader: `${HTTP_HEADERS.BEARER_PREFIX}${accessToken}`,
      idempotencyKey: '550e8400-e29b-41d4-a716-446655440301',
    });

    expect(result.statusCode).toBe(HttpStatus.OK);
    expect(result.body.success).toBe(true);
    expect(result.body.data).toBeNull();
    expect(revokeSession).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        sessionId: '550e8400-e29b-41d4-a716-446655440211',
        userId: '550e8400-e29b-41d4-a716-446655440110',
      }),
    );
  });

  it('never trusts forged tokens and still returns safe data: null envelope without revoking sessions', async () => {
    const revokeSession = jest.fn();
    const moduleRef = await createAuthLogoutTestHarness({ writeRepo: { revokeSession } });
    const service = moduleRef.get(AuthLogoutOrchestratorService);

    const result = await service.logout({
      authorizationHeader: `${HTTP_HEADERS.BEARER_PREFIX}forged.invalid.jwt`,
      idempotencyKey: '550e8400-e29b-41d4-a716-446655440302',
    });

    expect(result.statusCode).toBe(HttpStatus.OK);
    expect(result.body.data).toBeNull();
    expect(revokeSession).not.toHaveBeenCalled();
  });

  it('falls back to verifying refresh token signature when access header is missing', async () => {
    const refreshToken = await jwt.signAsync(
      {
        sub: '550e8400-e29b-41d4-a716-446655440110',
        deviceSessionId: '550e8400-e29b-41d4-a716-446655440215',
      },
      { secret: TEST_LOGOUT_CONFIG.JWT_REFRESH_SECRET, expiresIn: 3600 },
    );
    const revokeSession = jest.fn().mockResolvedValue(true);

    const moduleRef = await createAuthLogoutTestHarness({ writeRepo: { revokeSession } });
    const service = moduleRef.get(AuthLogoutOrchestratorService);

    await service.logout({
      refreshToken,
      idempotencyKey: '550e8400-e29b-41d4-a716-446655440303',
    });
    expect(revokeSession).toHaveBeenCalledTimes(1);
  });
});
