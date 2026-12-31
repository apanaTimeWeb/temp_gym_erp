// RESPONSIBILITY: Unit tests verifying /auth/me, idempotent refresh rotation, claim binding, reuse breach containment, and 410 set-cookie (Rules 52, 101, 103).
// FLOW: Isolated harness -> AuthSessionOrchestratorService & CommandController -> verifies security invariants.

import { JwtService } from '@nestjs/jwt';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { AuthSessionCommandController } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-controllers/auth-session-command.controller';
import {
  AuthSessionRefreshRejectedException,
  AuthSessionSetCookieRetiredException,
} from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-exceptions/auth-session-status-refresh-and-restore.exceptions';
import { AuthSessionWriteRepository } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-session-write.repository';
import { AuthSessionOrchestratorService } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-services/auth-session-orchestrator.service';
import {
  TEST_SESSION_CONFIG,
  createAuthSessionTestHarness,
} from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-tests/harness/auth-session.harness';
import { buildStoredRefreshTokenSeed } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-tests/harness/auth-session.seed';

import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { EntityManager } from 'typeorm';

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

  it('enriches getCurrentUser() with server-verified impersonation metadata for ghost sessions (F-007)', async () => {
    const profile = {
      id: '550e8400-e29b-41d4-a716-446655440110',
      name: 'Vikram Rao',
      email: 'owner@demo.gym',
      role: UserRole.ADMIN,
    };
    const meta = {
      impersonationSessionId: '550e8400-e29b-41d4-a716-446655440555',
      targetGymId: '550e8400-e29b-41d4-a716-446655440666',
      gymName: 'Iron Pulse Gym',
      gymCode: 'IRON01',
    };
    const findActiveImpersonationMeta = jest.fn().mockResolvedValue(meta);
    const moduleRef = await createAuthSessionTestHarness({
      readRepo: {
        findActiveUserProfile: jest.fn().mockResolvedValue(profile),
        findActiveImpersonationMeta,
      },
      writeRepo: {},
    });
    const service = moduleRef.get(AuthSessionOrchestratorService);

    await expect(
      service.getCurrentUser(profile.id, {
        userId: profile.id,
        role: UserRole.ADMIN,
        deviceSessionId: '550e8400-e29b-41d4-a716-446655440777',
        permVersion: 1,
        impersonatedBy: '550e8400-e29b-41d4-a716-446655440888',
      }),
    ).resolves.toEqual({
      ...profile,
      isGhost: true,
      tenantId: meta.targetGymId,
      ghostGymName: meta.gymName,
      ghostGymCode: meta.gymCode,
      impersonationSessionId: meta.impersonationSessionId,
    });
    expect(findActiveImpersonationMeta).toHaveBeenCalledWith(
      '550e8400-e29b-41d4-a716-446655440777',
    );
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

describe('AuthSessionWriteRepository (concurrency & TypeORM tuple safety)', () => {
  it('throws AuthSessionRefreshRejectedException when concurrent rotation matches 0 unrotated rows', async () => {
    const update = jest.fn().mockResolvedValueOnce({ affected: 0 });
    const insert = jest.fn();
    const manager = {
      getRepository: jest.fn(() => ({ update, insert, create: (v: unknown) => v })),
    } as unknown as EntityManager;

    const repo = new AuthSessionWriteRepository();
    await expect(
      repo.rotateRefreshToken(manager, {
        oldTokenId: 'tok-1',
        sessionId: 'sess-1',
        tokenFamilyId: 'fam-1',
        newTokenHash: 'hash-2',
        newExpiresAt: new Date(Date.now() + 60_000),
      }),
    ).rejects.toThrow(AuthSessionRefreshRejectedException);
    expect(insert).not.toHaveBeenCalled();
  });

  it('handles both [[], 0] and [[{ id }], 1] tuples safely in insertReplayRefreshToken()', async () => {
    const repo = new AuthSessionWriteRepository();
    const queryEmpty = jest.fn().mockResolvedValueOnce([[], 0]);
    await expect(
      repo.insertReplayRefreshToken({ query: queryEmpty } as unknown as EntityManager, {
        sessionId: 'sess-1',
        tokenFamilyId: 'fam-1',
        newTokenHash: 'hash-2',
        newExpiresAt: new Date(Date.now() + 60_000),
      }),
    ).resolves.toBe(false);

    const queryHit = jest.fn().mockResolvedValueOnce([[{ id: 'tok-2' }], 1]);
    await expect(
      repo.insertReplayRefreshToken({ query: queryHit } as unknown as EntityManager, {
        sessionId: 'sess-1',
        tokenFamilyId: 'fam-1',
        newTokenHash: 'hash-2',
        newExpiresAt: new Date(Date.now() + 60_000),
      }),
    ).resolves.toBe(true);
  });

  it('scopes revokeOnTokenReuse() device session and push device updates to userId', async () => {
    const updates: Array<{ where: unknown; patch: unknown }> = [];
    const insert = jest.fn().mockResolvedValue(undefined);
    const manager = {
      getRepository: jest.fn(() => ({
        update: jest.fn(async (where: unknown, patch: unknown) => {
          updates.push({ where, patch });
        }),
        insert,
      })),
    } as unknown as EntityManager;

    const repo = new AuthSessionWriteRepository();
    await repo.revokeOnTokenReuse(manager, {
      tokenId: 'tok-1',
      sessionId: 'sess-1',
      userId: 'user-1',
      role: UserRole.ADMIN,
      gymId: 'gym-1',
      correlationId: '550e8400-e29b-41d4-a716-446655440399',
    });
    expect(updates[1]?.where).toEqual({ id: 'sess-1', userId: 'user-1' });
    expect(updates[2]?.where).toEqual({ sessionId: 'sess-1', userId: 'user-1' });
    expect(insert).toHaveBeenCalledTimes(2);
  });
});
