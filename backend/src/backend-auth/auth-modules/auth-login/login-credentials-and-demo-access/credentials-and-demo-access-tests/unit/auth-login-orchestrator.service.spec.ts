// RESPONSIBILITY: Unit tests for AuthLoginOrchestratorService & AuthLoginCryptoService (Rules 35, 52, 54, 101).
// FLOW: Isolated harness -> verifies login success, scrypt tamper detection, lockout 429, inactive 403, and reset.

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  AuthLoginAccountInactiveException,
  AuthLoginAccountLockedException,
  AuthLoginInvalidCredentialsException,
} from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-exceptions/auth-login-credentials-and-demo-access.exceptions';
import { AuthLoginCryptoService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-crypto.service';
import { AuthLoginOrchestratorService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-orchestrator.service';
import { createAuthLoginTestHarness } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-tests/harness/auth-login.harness';
import { buildAuthLoginHarnessUser } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-tests/harness/auth-login.seed';

describe('AuthLoginOrchestratorService', () => {
  const crypto = new AuthLoginCryptoService();

  it('round-trips scrypt password hashing and rejects tampered passwords or malformed hashes', async () => {
    const hash = await crypto.hashPassword('StrongPass#1');
    expect(hash.startsWith('scrypt$')).toBe(true);
    await expect(crypto.verifyPassword('StrongPass#1', hash)).resolves.toBe(true);
    await expect(crypto.verifyPassword('WrongPass#1', hash)).resolves.toBe(false);
    await expect(crypto.verifyPassword('StrongPass#1', 'plaintext')).resolves.toBe(false);
  });

  it('authenticates valid credentials, resets lockout, persists session hash, and returns compact JWT pair', async () => {
    const passwordHash = await crypto.hashPassword('Secret123');
    const createSessionWithRefreshToken = jest.fn().mockResolvedValue(undefined);
    const recordSessionCreated = jest.fn().mockResolvedValue(undefined);
    const reset = jest.fn().mockResolvedValue(undefined);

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
    });
    const service = moduleRef.get(AuthLoginOrchestratorService);

    const result = await service.login({ email: '  OWNER@Demo.Gym ', password: 'Secret123' });

    expect(result.accessToken.split('.')).toHaveLength(3);
    expect(result.refreshToken.split('.')).toHaveLength(3);
    expect(result.user.role).toBe(UserRole.ADMIN);
    expect(reset).toHaveBeenCalledWith('owner@demo.gym');
    expect(createSessionWithRefreshToken).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ refreshTokenHash: crypto.hashToken(result.refreshToken) }),
    );
    expect(recordSessionCreated).toHaveBeenCalledTimes(1);
  });

  it('increments lockout counter and throws 401 on wrong password', async () => {
    const passwordHash = await crypto.hashPassword('Secret123');
    const recordFailure = jest.fn().mockResolvedValue(false);

    const moduleRef = await createAuthLoginTestHarness({
      readRepo: {
        findCredentialsByEmail: jest
          .fn()
          .mockResolvedValue(buildAuthLoginHarnessUser(passwordHash)),
      },
      writeRepo: {},
      lockoutService: {
        isLocked: jest.fn().mockResolvedValue(false),
        recordFailure,
        reset: jest.fn(),
      },
    });
    const service = moduleRef.get(AuthLoginOrchestratorService);

    await expect(service.login({ email: 'owner@demo.gym', password: 'wrong' })).rejects.toThrow(
      AuthLoginInvalidCredentialsException,
    );
    expect(recordFailure).toHaveBeenCalledWith('owner@demo.gym');
  });

  it('rejects locked accounts with 429 before querying credentials', async () => {
    const findCredentialsByEmail = jest.fn();
    const moduleRef = await createAuthLoginTestHarness({
      readRepo: { findCredentialsByEmail },
      writeRepo: {},
      lockoutService: { isLocked: jest.fn().mockResolvedValue(true) },
    });
    const service = moduleRef.get(AuthLoginOrchestratorService);

    await expect(service.login({ email: 'owner@demo.gym', password: 'Secret123' })).rejects.toThrow(
      AuthLoginAccountLockedException,
    );
    expect(findCredentialsByEmail).not.toHaveBeenCalled();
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

    await expect(service.login({ email: 'owner@demo.gym', password: 'Secret123' })).rejects.toThrow(
      AuthLoginAccountInactiveException,
    );
  });
});
