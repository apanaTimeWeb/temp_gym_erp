// RESPONSIBILITY: Unit tests verifying /auth/me, idempotent refresh rotation, claim binding, reuse breach containment, and 410 set-cookie (Rules 52, 101, 103).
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

import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

const KEY = '550e8400-e29b-41d4-a716-446655440288';

describe('AuthSessionOrchestratorService', () => {
  const jwt = new JwtService();
  const signRefresh = async (
    sub = '550e8400-e29b-41d4-a716-446655440110',
    deviceSessionId = '550e8400-e29b-41d4-a716-446655440211',
  ): Promise<string> =>
    jwt.signAsync(
      { sub, deviceSessionId },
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

  it('rotates a valid refresh token without storing raw tokens in idempotency_keys', async () => {
    const rawToken = await signRefresh();
    const rotateRefreshToken = jest.fn().mockResolvedValue(undefined);
    const revokeOnTokenReuse = jest.fn();
    let capturedInput: { payload: unknown } | undefined;
    let capturedBody: Record<string, unknown> | undefined;

    const moduleRef = await createAuthSessionTestHarness({
      readRepo: {
        findRefreshTokenByHash: jest.fn().mockResolvedValue(buildStoredRefreshTokenSeed()),
      },
      writeRepo: { rotateRefreshToken, revokeOnTokenReuse },
      idempotency: {
        executeOnce: jest.fn(async (input, action) => {
          capturedInput = input;
          const res = await action();
          capturedBody = res.body;
          return { replayed: false, statusCode: res.statusCode, body: res.body };
        }) as unknown as IdempotencyService['executeOnce'],
      },
    });
    const service = moduleRef.get(AuthSessionOrchestratorService);

    const result = await service.refreshSession(rawToken, KEY);
    expect(result.replayed).toBe(false);
    expect(result.payload.accessToken.split('.')).toHaveLength(3);
    expect(result.payload.refreshToken.split('.')).toHaveLength(3);
    expect(rotateRefreshToken).toHaveBeenCalledTimes(1);
    expect(revokeOnTokenReuse).not.toHaveBeenCalled();
    expect(JSON.stringify(capturedInput?.payload)).not.toContain(rawToken);
    expect(capturedBody).not.toHaveProperty('accessToken');
    expect(capturedBody).not.toHaveProperty('refreshToken');
  });

  it('replays rotated refresh safely under matching Idempotency-Key without triggering reuse revocation', async () => {
    const rawToken = await signRefresh();
    const revokeOnTokenReuse = jest.fn();
    const insertReplayRefreshToken = jest.fn().mockResolvedValue(true);

    const moduleRef = await createAuthSessionTestHarness({
      readRepo: {
        findRefreshTokenByHash: jest
          .fn()
          .mockResolvedValue(buildStoredRefreshTokenSeed({ rotatedAt: new Date() })),
      },
      writeRepo: { revokeOnTokenReuse, insertReplayRefreshToken },
      idempotency: {
        executeOnce: jest.fn().mockResolvedValue({
          replayed: true,
          statusCode: 200,
          body: {
            sessionId: '550e8400-e29b-41d4-a716-446655440211',
            userId: '550e8400-e29b-41d4-a716-446655440110',
          },
        }),
      },
    });
    const service = moduleRef.get(AuthSessionOrchestratorService);

    const result = await service.refreshSession(rawToken, KEY);
    expect(result.replayed).toBe(true);
    expect(insertReplayRefreshToken).toHaveBeenCalledTimes(1);
    expect(revokeOnTokenReuse).not.toHaveBeenCalled();
  });

  it('rejects refresh replay when session is concurrently revoked during insert (no TOCTOU race)', async () => {
    const rawToken = await signRefresh();
    const moduleRef = await createAuthSessionTestHarness({
      readRepo: {
        findRefreshTokenByHash: jest
          .fn()
          .mockResolvedValue(buildStoredRefreshTokenSeed({ rotatedAt: new Date() })),
      },
      writeRepo: { insertReplayRefreshToken: jest.fn().mockResolvedValue(false) },
      idempotency: {
        executeOnce: jest.fn().mockResolvedValue({
          replayed: true,
          statusCode: 200,
          body: {
            sessionId: '550e8400-e29b-41d4-a716-446655440211',
            userId: '550e8400-e29b-41d4-a716-446655440110',
          },
        }),
      },
    });
    const service = moduleRef.get(AuthSessionOrchestratorService);

    await expect(service.refreshSession(rawToken, KEY)).rejects.toThrow(
      AuthSessionRefreshRejectedException,
    );
  });

  it('revokes entire device session immediately when a rotated refresh token is reused with a new key (Rule 52)', async () => {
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

    await expect(service.refreshSession(rawToken, KEY)).rejects.toThrow(
      AuthSessionRefreshRejectedException,
    );
    expect(revokeOnTokenReuse).toHaveBeenCalledTimes(1);
    expect(rotateRefreshToken).not.toHaveBeenCalled();
  });

  it('rejects refresh JWT whose claims do not match stored token owner/session', async () => {
    const mismatchedToken = await signRefresh('550e8400-e29b-41d4-a716-446655449999');
    const moduleRef = await createAuthSessionTestHarness({
      readRepo: {
        findRefreshTokenByHash: jest.fn().mockResolvedValue(buildStoredRefreshTokenSeed()),
      },
      writeRepo: { rotateRefreshToken: jest.fn() },
    });
    const service = moduleRef.get(AuthSessionOrchestratorService);

    await expect(service.refreshSession(mismatchedToken, KEY)).rejects.toThrow(
      AuthSessionRefreshRejectedException,
    );
  });

  it('returns 410 Gone on permanently retired set-cookie routes', async () => {
    const moduleRef = await createAuthSessionTestHarness({ readRepo: {}, writeRepo: {} });
    const controller = moduleRef.get(AuthSessionCommandController);
    expect(() => controller.retiredSetCookie()).toThrow(AuthSessionSetCookieRetiredException);
  });
});
