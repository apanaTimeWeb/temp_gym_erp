// RESPONSIBILITY: Unit tests verifying /auth/me, refresh rotation, reuse breach containment, and 410 retired set-cookie (Rules 52, 101).
// FLOW: Isolated harness -> AuthSessionOrchestratorService & CommandController -> verifies security invariants.

import { JwtService } from '@nestjs/jwt';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { AuthSessionCommandController } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-controllers/auth-session-command.controller';
import {
  AuthSessionRefreshRejectedException,
  AuthSessionSetCookieRetiredException,
} from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-exceptions/auth-session-status-refresh-and-restore.exceptions';
import { AuthSessionOrchestratorService } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-services/auth-session-orchestrator.service';
import {
  TEST_SESSION_CONFIG,
  createAuthSessionTestHarness,
} from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-tests/harness/auth-session.harness';
import { buildStoredRefreshTokenSeed } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-tests/harness/auth-session.seed';

describe('AuthSessionOrchestratorService', () => {
  const jwt = new JwtService();
  const signRefresh = async (): Promise<string> =>
    jwt.signAsync(
      {
        sub: '550e8400-e29b-41d4-a716-446655440110',
        deviceSessionId: '550e8400-e29b-41d4-a716-446655440211',
      },
      { secret: String(TEST_SESSION_CONFIG.JWT_REFRESH_SECRET), expiresIn: 3600 },
    );

  it('returns active user profile for getCurrentUser()', async () => {
    const profile = {
      id: '550e8400-e29b-41d4-a716-446655440110',
      name: 'Vikram Rao',
      email: 'owner@demo.gym',
      role: UserRole.ADMIN,
    };
    const moduleRef = await createAuthSessionTestHarness({
      readRepo: { findActiveUserProfile: jest.fn().mockResolvedValue(profile) },
      writeRepo: {},
    });
    const service = moduleRef.get(AuthSessionOrchestratorService);

    await expect(service.getCurrentUser(profile.id)).resolves.toEqual(profile);
  });

  it('rotates a valid unrotated refresh token and returns fresh access + refresh JWTs', async () => {
    const rawToken = await signRefresh();
    const rotateRefreshToken = jest.fn().mockResolvedValue(undefined);
    const revokeOnTokenReuse = jest.fn();

    const moduleRef = await createAuthSessionTestHarness({
      readRepo: {
        findRefreshTokenByHash: jest.fn().mockResolvedValue(buildStoredRefreshTokenSeed()),
      },
      writeRepo: { rotateRefreshToken, revokeOnTokenReuse },
    });
    const service = moduleRef.get(AuthSessionOrchestratorService);

    const result = await service.refreshSession(rawToken);
    expect(result.accessToken.split('.')).toHaveLength(3);
    expect(result.refreshToken.split('.')).toHaveLength(3);
    expect(rotateRefreshToken).toHaveBeenCalledTimes(1);
    expect(revokeOnTokenReuse).not.toHaveBeenCalled();
  });

  it('revokes entire device session immediately when a rotated refresh token is reused (Rule 52)', async () => {
    const rawToken = await signRefresh();
    const rotateRefreshToken = jest.fn();
    const revokeOnTokenReuse = jest.fn().mockResolvedValue(undefined);

    const moduleRef = await createAuthSessionTestHarness({
      readRepo: {
        findRefreshTokenByHash: jest
          .fn()
          .mockResolvedValue(buildStoredRefreshTokenSeed({ rotatedAt: new Date() })),
      },
      writeRepo: { rotateRefreshToken, revokeOnTokenReuse },
    });
    const service = moduleRef.get(AuthSessionOrchestratorService);

    await expect(service.refreshSession(rawToken)).rejects.toThrow(
      AuthSessionRefreshRejectedException,
    );
    expect(revokeOnTokenReuse).toHaveBeenCalledTimes(1);
    expect(rotateRefreshToken).not.toHaveBeenCalled();
  });

  it('returns 410 Gone on permanently retired set-cookie routes', async () => {
    const moduleRef = await createAuthSessionTestHarness({ readRepo: {}, writeRepo: {} });
    const controller = moduleRef.get(AuthSessionCommandController);
    expect(() => controller.retiredSetCookie()).toThrow(AuthSessionSetCookieRetiredException);
  });
});
