// RESPONSIBILITY: Unit tests for AuthLogoutOrchestratorService verifying signed-JWT revocation & safe no-op fallback (Rules 52, 101).
// FLOW: Isolated harness -> AuthLogoutOrchestratorService -> verifies WriteRepo revocation and data: null envelope.

import { HttpStatus } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import { AuthLogoutWriteRepository } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-repositories/auth-logout-write.repository';
import { AuthLogoutOrchestratorService } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-services/auth-logout-orchestrator.service';
import {
  TEST_LOGOUT_CONFIG,
  createAuthLogoutTestHarness,
} from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-tests/harness/auth-logout.harness';

import type { EntityManager } from 'typeorm';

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

describe('AuthLogoutWriteRepository (TypeORM 0.3.31 RETURNING tuple safety)', () => {
  const input = {
    sessionId: '550e8400-e29b-41d4-a716-446655440211',
    userId: '550e8400-e29b-41d4-a716-446655440110',
    actorRole: UserRole.ADMIN,
    gymId: '550e8400-e29b-41d4-a716-446655440120',
    correlationId: '550e8400-e29b-41d4-a716-446655440399',
    ipAddress: null,
  };

  it('returns false and skips refresh/push/outbox/audit writes on empty TypeORM [[], 0] tuple', async () => {
    const query = jest.fn().mockResolvedValueOnce([[], 0]);
    const insert = jest.fn();
    const manager = {
      query,
      getRepository: jest.fn(() => ({ insert })),
    } as unknown as EntityManager;

    const repo = new AuthLogoutWriteRepository();
    await expect(repo.revokeSession(manager, input)).resolves.toBe(false);
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]?.[0]).toContain('"revoked_at" IS NULL');
    expect(insert).not.toHaveBeenCalled();
  });

  it('revokes session, refresh tokens, user-scoped push devices, and appends 1 outbox + 1 audit row on [[{ id }], 1]', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([[{ id: input.sessionId }], 1])
      .mockResolvedValueOnce([[], 1])
      .mockResolvedValueOnce([[], 1]);
    const insert = jest.fn().mockResolvedValue(undefined);
    const manager = {
      query,
      getRepository: jest.fn(() => ({ insert })),
    } as unknown as EntityManager;

    const repo = new AuthLogoutWriteRepository();
    await expect(repo.revokeSession(manager, input)).resolves.toBe(true);
    expect(query).toHaveBeenCalledTimes(3);
    expect(query.mock.calls[2]?.[0]).toContain('"user_id" = $3');
    expect(query.mock.calls[2]?.[2]).toBeUndefined();
    expect(query.mock.calls[2]?.[1]).toEqual([expect.any(Date), input.sessionId, input.userId]);
    expect(insert).toHaveBeenCalledTimes(2);
  });
});
