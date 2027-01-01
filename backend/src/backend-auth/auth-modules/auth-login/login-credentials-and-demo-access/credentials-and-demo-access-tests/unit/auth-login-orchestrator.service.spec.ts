// RESPONSIBILITY: Unit tests for AuthLoginOrchestratorService & AuthLoginCryptoService (Rules 35, 52, 54, 101, 103).
// FLOW: Isolated harness -> verifies login success, scrypt timing-safe check, zero raw tokens in idempotency, lockout 429 & event, replay, inactive 403.

import { UserRole } from '@/core/constants/auth.roles.constants';
import { EventsOutboxEntity } from '@/core/entities/events-outbox.entity';
import { computePayloadHash } from '@/core/utils/uuid.utils';

import {
  AuthLoginAccountInactiveException,
  AuthLoginAccountLockedException,
  AuthLoginInvalidCredentialsException,
  AuthLoginMfaRequiredException,
} from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-exceptions/auth-login-credentials-and-demo-access.exceptions';
import { AuthLoginWriteRepository } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-login-write.repository';
import { AuthLoginCryptoService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-crypto.service';
import { AuthLoginOrchestratorService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-orchestrator.service';
import { createAuthLoginTestHarness } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-tests/harness/auth-login.harness';
import { buildAuthLoginHarnessUser } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-tests/harness/auth-login.seed';

import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

const VALID_IDEMPOTENCY_KEY = '550e8400-e29b-41d4-a716-446655440188';
const EXISTING_SESSION_ID = '550e8400-e29b-41d4-a716-446655440177';

describe('AuthLoginOrchestratorService', () => {
  const crypto = new AuthLoginCryptoService();

  it('round-trips scrypt password hashing and rejects tampered passwords or malformed hashes', async () => {
    const hash = await crypto.hashPassword('StrongPass#1');
    expect(hash.startsWith('scrypt$')).toBe(true);
    await expect(crypto.verifyPassword('StrongPass#1', hash)).resolves.toBe(true);
    await expect(crypto.verifyPassword('WrongPass#1', hash)).resolves.toBe(false);
    await expect(crypto.verifyPassword('StrongPass#1', 'plaintext')).resolves.toBe(false);
  });

  it('authenticates valid credentials, resets lockout, keeps raw tokens out of idempotency_keys, and returns JWT pair', async () => {
    const passwordHash = await crypto.hashPassword('Secret123');
    const createSessionWithRefreshToken = jest.fn().mockResolvedValue(undefined);
    const recordSessionCreated = jest.fn().mockResolvedValue(undefined);
    const reset = jest.fn().mockResolvedValue(undefined);
    let capturedInput: { payload: unknown } | undefined;
    let capturedBody: Record<string, unknown> | undefined;

    const moduleRef = await createAuthLoginTestHarness({
      readRepo: {
        findCredentialsByEmail: jest
          .fn()
          .mockResolvedValue(buildAuthLoginHarnessUser(passwordHash)),
      },
      writeRepo: { createSessionWithRefreshToken, recordSessionCreated },
      lockoutService: {
        isLocked: jest.fn().mockResolvedValue(false),
        recordFailure: jest.fn(),
        reset,
      },
      idempotency: {
        executeOnce: jest.fn(async (input, action) => {
          capturedInput = input;
          const res = await action();
          capturedBody = res.body;
          return { replayed: false, statusCode: res.statusCode, body: res.body };
        }) as unknown as IdempotencyService['executeOnce'],
      },
    });
    const service = moduleRef.get(AuthLoginOrchestratorService);

    const result = await service.login(
      { email: '  OWNER@Demo.Gym ', password: 'Secret123' },
      VALID_IDEMPOTENCY_KEY,
    );

    expect(result.replayed).toBe(false);
    expect(result.payload.accessToken.split('.')).toHaveLength(3);
    expect(result.payload.refreshToken.split('.')).toHaveLength(3);
    expect(result.payload.user.role).toBe(UserRole.ADMIN);
    expect(reset).toHaveBeenCalledWith('owner@demo.gym');
    expect(createSessionWithRefreshToken).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ refreshTokenHash: crypto.hashToken(result.payload.refreshToken) }),
    );
    expect(recordSessionCreated).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(capturedInput?.payload)).not.toContain('Secret123');
    expect(capturedBody).not.toHaveProperty('accessToken');
    expect(capturedBody).not.toHaveProperty('refreshToken');
  });

  it('replays active session without creating duplicate auth_device_sessions rows', async () => {
    const passwordHash = await crypto.hashPassword('Secret123');
    const createSessionWithRefreshToken = jest.fn();
    const insertRefreshTokenForSession = jest.fn().mockResolvedValue(true);
    const isSessionActive = jest.fn().mockResolvedValue(true);

    const moduleRef = await createAuthLoginTestHarness({
      readRepo: {
        findCredentialsByEmail: jest
          .fn()
          .mockResolvedValue(buildAuthLoginHarnessUser(passwordHash)),
        isSessionActive,
      },
      writeRepo: { createSessionWithRefreshToken, insertRefreshTokenForSession },
      lockoutService: { isLocked: jest.fn().mockResolvedValue(false) },
      idempotency: {
        executeOnce: jest.fn().mockResolvedValue({
          replayed: true,
          statusCode: 200,
          body: {
            sessionId: EXISTING_SESSION_ID,
            user: {
              id: '550e8400-e29b-41d4-a716-446655440110',
              name: 'Vikram Rao',
              email: 'owner@demo.gym',
              role: UserRole.ADMIN,
            },
          },
        }),
      },
    });
    const service = moduleRef.get(AuthLoginOrchestratorService);

    const result = await service.login(
      { email: 'owner@demo.gym', password: 'Secret123' },
      VALID_IDEMPOTENCY_KEY,
    );

    expect(result.replayed).toBe(true);
    expect(isSessionActive).toHaveBeenCalledWith(EXISTING_SESSION_ID);
    expect(createSessionWithRefreshToken).not.toHaveBeenCalled();
    expect(insertRefreshTokenForSession).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ sessionId: EXISTING_SESSION_ID }),
    );
  });

  it('increments lockout counter, emits redacted AUTH.ACCOUNT.LOCKED when threshold hits, and throws 401', async () => {
    const passwordHash = await crypto.hashPassword('Secret123');
    const recordFailure = jest.fn().mockResolvedValue(true);
    const recordAccountLocked = jest.fn().mockResolvedValue(undefined);

    const moduleRef = await createAuthLoginTestHarness({
      readRepo: {
        findCredentialsByEmail: jest
          .fn()
          .mockResolvedValue(buildAuthLoginHarnessUser(passwordHash)),
      },
      writeRepo: { recordAccountLocked },
      lockoutService: {
        isLocked: jest.fn().mockResolvedValue(false),
        recordFailure,
        reset: jest.fn(),
      },
    });
    const service = moduleRef.get(AuthLoginOrchestratorService);

    await expect(
      service.login({ email: 'owner@demo.gym', password: 'wrong' }, VALID_IDEMPOTENCY_KEY),
    ).rejects.toThrow(AuthLoginInvalidCredentialsException);
    expect(recordFailure).toHaveBeenCalledWith('owner@demo.gym');
    expect(recordAccountLocked).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ emailHash: computePayloadHash('owner@demo.gym') }),
    );
  });

  it('runs timing-equalized scrypt check even when email does not exist', async () => {
    const verifySpy = jest.spyOn(AuthLoginCryptoService.prototype, 'verifyPassword');
    const moduleRef = await createAuthLoginTestHarness({
      readRepo: { findCredentialsByEmail: jest.fn().mockResolvedValue(null) },
      writeRepo: {},
      lockoutService: {
        isLocked: jest.fn().mockResolvedValue(false),
        recordFailure: jest.fn().mockResolvedValue(false),
      },
    });
    const service = moduleRef.get(AuthLoginOrchestratorService);

    await expect(
      service.login({ email: 'nobody@demo.gym', password: 'wrong' }, VALID_IDEMPOTENCY_KEY),
    ).rejects.toThrow(AuthLoginInvalidCredentialsException);
    expect(verifySpy).toHaveBeenCalledTimes(1);
    verifySpy.mockRestore();
  });

  it('rejects locked accounts with 429 before querying credentials', async () => {
    const findCredentialsByEmail = jest.fn();
    const moduleRef = await createAuthLoginTestHarness({
      readRepo: { findCredentialsByEmail },
      writeRepo: {},
      lockoutService: { isLocked: jest.fn().mockResolvedValue(true) },
    });
    const service = moduleRef.get(AuthLoginOrchestratorService);

    await expect(
      service.login({ email: 'owner@demo.gym', password: 'Secret123' }, VALID_IDEMPOTENCY_KEY),
    ).rejects.toThrow(AuthLoginAccountLockedException);
    expect(findCredentialsByEmail).not.toHaveBeenCalled();
  });

  it('rejects replay if session is concurrently revoked during token insert (no TOCTOU resurrection)', async () => {
    const passwordHash = await crypto.hashPassword('Secret123');
    const moduleRef = await createAuthLoginTestHarness({
      readRepo: {
        findCredentialsByEmail: jest
          .fn()
          .mockResolvedValue(buildAuthLoginHarnessUser(passwordHash)),
        isSessionActive: jest.fn().mockResolvedValue(true),
      },
      writeRepo: { insertRefreshTokenForSession: jest.fn().mockResolvedValue(false) },
      lockoutService: { isLocked: jest.fn().mockResolvedValue(false) },
      idempotency: {
        executeOnce: jest.fn().mockResolvedValue({
          replayed: true,
          statusCode: 200,
          body: {
            sessionId: EXISTING_SESSION_ID,
            user: {
              id: '550e8400-e29b-41d4-a716-446655440110',
              name: 'Vikram Rao',
              email: 'owner@demo.gym',
              role: UserRole.ADMIN,
            },
          },
        }),
      },
    });
    const service = moduleRef.get(AuthLoginOrchestratorService);

    await expect(
      service.login({ email: 'owner@demo.gym', password: 'Secret123' }, VALID_IDEMPOTENCY_KEY),
    ).rejects.toThrow(AuthLoginInvalidCredentialsException);
  });

  it('derives a valid UUID aggregateId for events_outbox when locking out an unknown email', async () => {
    const outboxInsert = jest.fn().mockResolvedValue(undefined);
    const auditInsert = jest.fn().mockResolvedValue(undefined);
    const manager = {
      getRepository: (entity: unknown) =>
        entity === EventsOutboxEntity ? { insert: outboxInsert } : { insert: auditInsert },
    };
    const repo = new AuthLoginWriteRepository();
    const emailHash = computePayloadHash('ghost@demo.gym');

    await repo.recordAccountLocked(manager as never, {
      userId: null,
      emailHash,
      role: null,
      gymId: null,
      correlationId: '550e8400-e29b-41d4-a716-446655440199',
    });

    const outboxArg = outboxInsert.mock.calls[0]?.[0] as { aggregateId: string };
    expect(outboxArg.aggregateId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(auditInsert).toHaveBeenCalledWith(expect.objectContaining({ entityId: emailHash }));
  });

  it('rejects inactive users with 403 even after password verification', async () => {
    const passwordHash = await crypto.hashPassword('Secret123');
    const moduleRef = await createAuthLoginTestHarness({
      readRepo: {
        findCredentialsByEmail: jest
          .fn()
          .mockResolvedValue(buildAuthLoginHarnessUser(passwordHash, { isActive: false })),
      },
      writeRepo: {},
      lockoutService: { isLocked: jest.fn().mockResolvedValue(false), recordFailure: jest.fn() },
    });
    const service = moduleRef.get(AuthLoginOrchestratorService);

    await expect(
      service.login({ email: 'owner@demo.gym', password: 'Secret123' }, VALID_IDEMPOTENCY_KEY),
    ).rejects.toThrow(AuthLoginAccountInactiveException);
  });

  it('fails closed with 403 AUTH.LOGIN.MFA_REQUIRED when mfa_enabled=true (BUG-0253)', async () => {
    const passwordHash = await crypto.hashPassword('Secret123');
    const createSessionWithRefreshToken = jest.fn();
    const moduleRef = await createAuthLoginTestHarness({
      readRepo: {
        findCredentialsByEmail: jest
          .fn()
          .mockResolvedValue(buildAuthLoginHarnessUser(passwordHash, { mfaEnabled: true })),
      },
      writeRepo: { createSessionWithRefreshToken },
      lockoutService: { isLocked: jest.fn().mockResolvedValue(false), recordFailure: jest.fn() },
    });
    const service = moduleRef.get(AuthLoginOrchestratorService);

    await expect(
      service.login({ email: 'owner@demo.gym', password: 'Secret123' }, VALID_IDEMPOTENCY_KEY),
    ).rejects.toThrow(AuthLoginMfaRequiredException);
    expect(createSessionWithRefreshToken).not.toHaveBeenCalled();
  });

  it('fails closed on idempotent replay too if mfa_enabled was turned on after initial session creation', async () => {
    const passwordHash = await crypto.hashPassword('Secret123');
    const insertRefreshTokenForSession = jest.fn();
    const moduleRef = await createAuthLoginTestHarness({
      readRepo: {
        findCredentialsByEmail: jest
          .fn()
          .mockResolvedValue(buildAuthLoginHarnessUser(passwordHash, { mfaEnabled: true })),
        isSessionActive: jest.fn().mockResolvedValue(true),
      },
      writeRepo: { insertRefreshTokenForSession },
      lockoutService: { isLocked: jest.fn().mockResolvedValue(false) },
      idempotency: {
        executeOnce: jest.fn().mockResolvedValue({
          replayed: true,
          statusCode: 200,
          body: {
            sessionId: EXISTING_SESSION_ID,
            user: {
              id: '550e8400-e29b-41d4-a716-446655440110',
              name: 'Vikram Rao',
              email: 'owner@demo.gym',
              role: UserRole.ADMIN,
            },
          },
        }),
      },
    });
    const service = moduleRef.get(AuthLoginOrchestratorService);

    await expect(
      service.login({ email: 'owner@demo.gym', password: 'Secret123' }, VALID_IDEMPOTENCY_KEY),
    ).rejects.toThrow(AuthLoginMfaRequiredException);
    expect(insertRefreshTokenForSession).not.toHaveBeenCalled();
  });
});
