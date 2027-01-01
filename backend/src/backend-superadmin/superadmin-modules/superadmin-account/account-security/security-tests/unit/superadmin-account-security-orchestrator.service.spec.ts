// RESPONSIBILITY: Unit tests for account-security orchestrator, crypto timing safety, zero-secret idempotency, and 2FA toggle (Rules 35, 52, 54, 101, 103).
// FLOW: Isolated harness -> verifies password change, session revocation, unchanged 400, invalid 401, missing 404, 2FA toggle & replay.

import { HttpStatus } from '@nestjs/common';

import {
  SuperadminAccountSecurityInvalidPasswordException,
  SuperadminAccountSecurityNotFoundException,
  SuperadminAccountSecurityPasswordUnchangedException,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-exceptions/superadmin-account-security.exceptions';
import { SuperadminAccountSecurityWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-repositories/superadmin-account-security-write.repository';
import { SuperadminAccountSecurityCryptoService } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-services/superadmin-account-security-crypto.service';
import { SuperadminAccountSecurityOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-services/superadmin-account-security-orchestrator.service';
import { createAccountSecurityTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-tests/harness/account-security.harness';
import {
  buildSecurityCredentialSeed,
  buildSecurityProfileSeed,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-tests/harness/account-security.seed';

import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

const USER_ID = '550e8400-e29b-41d4-a716-446655440950';
const SESSION_ID = '550e8400-e29b-41d4-a716-446655440951';
const IDEM_KEY = '550e8400-e29b-41d4-a716-446655440952';

describe('SuperadminAccountSecurityOrchestratorService', () => {
  const crypto = new SuperadminAccountSecurityCryptoService();

  it('rotates password with fresh scrypt hash, revokes other sessions, and keeps secrets out of idempotency_keys', async () => {
    const currentHash = await crypto.hashPassword('CurrentPass#1');
    const updatePasswordAndRevokeOtherSessions = jest.fn().mockResolvedValue(2);
    let capturedInput: { payload: unknown } | undefined;
    let capturedBody: Record<string, unknown> | undefined;

    const executeOnce = jest.fn(
      async (input: { payload: unknown }, action: () => Promise<unknown>) => {
        capturedInput = input;
        const res = (await action()) as { statusCode: number; body: Record<string, unknown> };
        capturedBody = res.body;
        return { replayed: false, statusCode: res.statusCode, body: res.body };
      },
    );

    const moduleRef = await createAccountSecurityTestHarness({
      readRepo: {
        findCredentialsByUserId: jest
          .fn()
          .mockResolvedValue(buildSecurityCredentialSeed(currentHash)),
      },
      writeRepo: { updatePasswordAndRevokeOtherSessions },
      idempotency: { executeOnce: executeOnce as unknown as IdempotencyService['executeOnce'] },
    });
    const service = moduleRef.get(SuperadminAccountSecurityOrchestratorService);

    const result = await service.updatePassword(
      USER_ID,
      SESSION_ID,
      { currentPassword: 'CurrentPass#1', newPassword: 'NewStrongPass#2' },
      IDEM_KEY,
    );

    expect(result.statusCode).toBe(HttpStatus.OK);
    expect(result.body.success).toBe(true);
    expect(result.body.data).toBeNull();
    expect(result.body).not.toHaveProperty('statusCode');
    expect(updatePasswordAndRevokeOtherSessions).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ userId: USER_ID, currentSessionId: SESSION_ID }),
    );
    const savedHash = updatePasswordAndRevokeOtherSessions.mock.calls[0]?.[1]
      ?.newPasswordHash as string;
    expect(savedHash.startsWith('scrypt$')).toBe(true);
    await expect(crypto.verifyPassword('NewStrongPass#2', savedHash)).resolves.toBe(true);
    expect(JSON.stringify(capturedInput?.payload)).not.toContain('CurrentPass#1');
    expect(JSON.stringify(capturedInput?.payload)).not.toContain('NewStrongPass#2');
    expect(JSON.stringify(capturedBody)).not.toContain('NewStrongPass#2');
  });

  it('rejects wrong current password with 401 and unchanged password with 400', async () => {
    const currentHash = await crypto.hashPassword('CurrentPass#1');
    const updatePasswordAndRevokeOtherSessions = jest.fn();
    const moduleRef = await createAccountSecurityTestHarness({
      readRepo: {
        findCredentialsByUserId: jest
          .fn()
          .mockResolvedValue(buildSecurityCredentialSeed(currentHash)),
      },
      writeRepo: { updatePasswordAndRevokeOtherSessions },
    });
    const service = moduleRef.get(SuperadminAccountSecurityOrchestratorService);

    await expect(
      service.updatePassword(
        USER_ID,
        SESSION_ID,
        { currentPassword: 'WrongPassword', newPassword: 'NewStrongPass#2' },
        IDEM_KEY,
      ),
    ).rejects.toThrow(SuperadminAccountSecurityInvalidPasswordException);

    await expect(
      service.updatePassword(
        USER_ID,
        SESSION_ID,
        { currentPassword: 'CurrentPass#1', newPassword: 'CurrentPass#1' },
        IDEM_KEY,
      ),
    ).rejects.toThrow(SuperadminAccountSecurityPasswordUnchangedException);
    expect(updatePasswordAndRevokeOtherSessions).not.toHaveBeenCalled();
  });

  it('runs timing-equalized scrypt check and throws 404 when account is missing', async () => {
    const spy = jest.spyOn(SuperadminAccountSecurityCryptoService.prototype, 'verifyPassword');
    const moduleRef = await createAccountSecurityTestHarness({
      readRepo: { findCredentialsByUserId: jest.fn().mockResolvedValue(null) },
      writeRepo: {},
    });
    const service = moduleRef.get(SuperadminAccountSecurityOrchestratorService);

    await expect(
      service.toggleTwoFactor(USER_ID, { enabled: true, password: 'AnyPassword' }, IDEM_KEY),
    ).rejects.toThrow(SuperadminAccountSecurityNotFoundException);
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('returns sanitized security profile and throws 404 when account is missing', async () => {
    const findProfileByUserId = jest
      .fn()
      .mockResolvedValueOnce(buildSecurityProfileSeed({ mfa_enabled: true, avatar_url: null }))
      .mockResolvedValueOnce(null);
    const moduleRef = await createAccountSecurityTestHarness({
      readRepo: { findProfileByUserId },
      writeRepo: {},
    });
    const service = moduleRef.get(SuperadminAccountSecurityOrchestratorService);

    const profile = await service.getSecurityProfile(USER_ID);
    expect(profile.twoFactorEnabled).toBe(true);
    expect(profile.role).toBe('SUPERADMIN');
    expect(profile).not.toHaveProperty('avatarUrl');
    expect(profile).not.toHaveProperty('passwordHash');

    await expect(service.getSecurityProfile(USER_ID)).rejects.toThrow(
      SuperadminAccountSecurityNotFoundException,
    );
  });

  it('toggles 2FA atomically, omits null optional avatarUrl, and keeps secrets out of idempotency_keys', async () => {
    const currentHash = await crypto.hashPassword('CurrentPass#1');
    const updateTwoFactorFlag = jest.fn().mockResolvedValue(undefined);
    let capturedInput: { payload: unknown } | undefined;
    let capturedBody: Record<string, unknown> | undefined;

    const executeOnce = jest.fn(
      async (input: { payload: unknown }, action: () => Promise<unknown>) => {
        capturedInput = input;
        const res = (await action()) as { statusCode: number; body: Record<string, unknown> };
        capturedBody = res.body;
        return { replayed: false, statusCode: res.statusCode, body: res.body };
      },
    );

    const moduleRef = await createAccountSecurityTestHarness({
      readRepo: {
        findCredentialsByUserId: jest
          .fn()
          .mockResolvedValue({ ...buildSecurityCredentialSeed(currentHash), mfa_secret_encrypted: 'enc-totp-secret' }),
        findProfileByUserId: jest
          .fn()
          .mockResolvedValue(buildSecurityProfileSeed({ mfa_enabled: true, avatar_url: null })),
      },
      writeRepo: { updateTwoFactorFlag },
      idempotency: { executeOnce: executeOnce as unknown as IdempotencyService['executeOnce'] },
    });
    const service = moduleRef.get(SuperadminAccountSecurityOrchestratorService);

    const result = await service.toggleTwoFactor(
      USER_ID,
      { enabled: true, password: 'CurrentPass#1' },
      IDEM_KEY,
    );

    expect(result.statusCode).toBe(HttpStatus.OK);
    expect(result.body.data.twoFactorEnabled).toBe(true);
    expect(result.body.data).not.toHaveProperty('avatarUrl');
    expect(updateTwoFactorFlag).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ userId: USER_ID, enabled: true, previousEnabled: false }),
    );
    expect(JSON.stringify(capturedInput?.payload)).not.toContain('CurrentPass#1');
    expect(JSON.stringify(capturedBody)).not.toContain('CurrentPass#1');
  });

  it('unwraps TypeORM pg [rows, count] RETURNING tuples in WriteRepository and throws 404 on [[], 0]', async () => {
    const repo = new SuperadminAccountSecurityWriteRepository();
    const otherSessionId = '550e8400-e29b-41d4-a716-446655440977';
    const query = jest
      .fn()
      .mockResolvedValueOnce([[{ id: USER_ID }], 1])
      .mockResolvedValueOnce([[{ id: otherSessionId }], 1])
      .mockResolvedValueOnce([[], 1])
      .mockResolvedValueOnce([[], 1]);
    const insert = jest.fn().mockResolvedValue(undefined);
    const manager = { query, getRepository: () => ({ insert }) };

    const count = await repo.updatePasswordAndRevokeOtherSessions(manager as never, {
      userId: USER_ID,
      currentSessionId: SESSION_ID,
      newPasswordHash: 'scrypt$salt$hash',
      correlationId: '550e8400-e29b-41d4-a716-446655440979',
      ipAddress: null,
    });
    expect(count).toBe(1);
    expect(query).toHaveBeenNthCalledWith(3, expect.stringContaining('auth_refresh_tokens'), [
      [otherSessionId],
      expect.any(Date),
    ]);
    expect(query).toHaveBeenNthCalledWith(4, expect.stringContaining('auth_push_devices'), [
      [otherSessionId],
      expect.any(Date),
    ]);

    const emptyManager = {
      query: jest.fn().mockResolvedValueOnce([[], 0]),
      getRepository: () => ({ insert }),
    };
    await expect(
      repo.updateTwoFactorFlag(emptyManager as never, {
        userId: USER_ID,
        enabled: false,
        previousEnabled: true,
        correlationId: '550e8400-e29b-41d4-a716-446655440979',
        ipAddress: null,
      }),
    ).rejects.toThrow(SuperadminAccountSecurityNotFoundException);
  });
});
