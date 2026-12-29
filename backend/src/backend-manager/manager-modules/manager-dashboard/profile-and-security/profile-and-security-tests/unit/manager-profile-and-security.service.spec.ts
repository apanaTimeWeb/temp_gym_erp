// RESPONSIBILITY: Unit tests covering profile read, DB error bubbling, sanitization, idempotent updates, and password rotation (Rules 35, 46, 52, 103).
// FLOW: Jest -> createProfileAndSecurityTestHarness -> verifies happy, validation, auth, and security paths.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  ManagerProfileInvalidNameException,
  ManagerProfileInvalidPasswordException,
  ManagerProfileInvalidPhoneException,
  ManagerProfileNotFoundException,
  ManagerProfilePasswordMismatchException,
  ManagerProfilePasswordUnchangedException,
  ManagerProfileQueryFailedException,
  ManagerProfileUnauthenticatedException,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-exceptions/manager-profile-and-security.exceptions';
import { mapProfileRowToDomain } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-mappers/manager-profile-and-security.mapper';
import { ManagerProfileAndSecurityReadRepository } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-repositories/manager-profile-and-security-read.repository';
import { PROFILE_SECURITY_SEED_IDS } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-tests/fixtures/manager-profile-and-security-mock-scenarios';
import {
  createProfileAndSecurityTestHarness,
  type ProfileSecurityHarnessDeps,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-tests/harness/profile-and-security.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { TransactionSession } from '@/infrastructure/database/unit-of-work.service';
import type { DataSource, EntityManager } from 'typeorm';

const ACTOR: AuthenticatedActor = {
  userId: PROFILE_SECURITY_SEED_IDS.USER_ID,
  role: UserRole.MANAGER,
  deviceSessionId: PROFILE_SECURITY_SEED_IDS.SESSION_ID,
  permVersion: 1,
};

function buildHarness(): {
  deps: ProfileSecurityHarnessDeps;
  harness: ReturnType<typeof createProfileAndSecurityTestHarness>;
} {
  const fakeDataSource = {} as DataSource;
  const fakeManager = {} as EntityManager;
  const deps: ProfileSecurityHarnessDeps = {
    masterDb: { getDataSource: jest.fn().mockResolvedValue(fakeDataSource) },
    unitOfWork: {
      execute: jest.fn(async (_ds: DataSource, work: (s: TransactionSession) => Promise<unknown>) =>
        work({ manager: fakeManager, onAfterCommit: jest.fn() }),
      ),
    } as ProfileSecurityHarnessDeps['unitOfWork'],
    idempotency: {
      executeOnce: jest.fn(
        async (_input: unknown, action: () => Promise<{ statusCode: number; body: Record<string, unknown> }>) => {
          const res = await action();
          return { replayed: false, statusCode: res.statusCode, body: res.body };
        },
      ),
    } as ProfileSecurityHarnessDeps['idempotency'],
    tenantContext: {
      getGymId: jest.fn().mockReturnValue(PROFILE_SECURITY_SEED_IDS.GYM_ID),
      getBranchId: jest.fn().mockReturnValue(PROFILE_SECURITY_SEED_IDS.BRANCH_ID),
      getRequestId: jest.fn().mockReturnValue(PROFILE_SECURITY_SEED_IDS.REQUEST_ID),
    },
    readRepo: {
      findProfileByUserAndScope: jest.fn(),
      findCredentialsByUserAndScope: jest.fn(),
      findBranchNameById: jest.fn(),
    } as unknown as ProfileSecurityHarnessDeps['readRepo'],
    writeRepo: {
      updateProfile: jest.fn(),
      updatePasswordAndRevokeOtherSessions: jest.fn(),
    } as unknown as ProfileSecurityHarnessDeps['writeRepo'],
  };
  return { deps, harness: createProfileAndSecurityTestHarness(deps) };
}

describe('ManagerProfileAndSecurity — Service & Controller Unit Tests', () => {
  it('fetches profile combining MASTER_DB user row and TENANT_DB branch name', async () => {
    const { deps, harness } = buildHarness();
    deps.readRepo.findProfileByUserAndScope.mockResolvedValue({
      id: PROFILE_SECURITY_SEED_IDS.USER_ID,
      full_name: 'Vikram Singh',
      email: 'vikram.manager@gym.com',
      phone: '+919876543210',
      role: UserRole.MANAGER,
      created_at: new Date('2023-01-15T10:00:00.000Z'),
    });
    deps.readRepo.findBranchNameById.mockResolvedValue('Koregaon Park Branch');

    const profile = await harness.queryController.fetchProfile(ACTOR, {});
    expect(profile.branchName).toBe('Koregaon Park Branch');
    expect(profile.avatarInitial).toBe('V');
    expect(profile.joinedAt).toBe('2023-01-15T10:00:00.000Z');
  });

  it('throws 401 without actor, 404 when account missing, and 500 on DB failure (never fakes empty)', async () => {
    const { deps, harness } = buildHarness();
    await expect(harness.queryController.fetchProfile(undefined, {})).rejects.toThrow(
      ManagerProfileUnauthenticatedException,
    );

    deps.readRepo.findProfileByUserAndScope.mockResolvedValue(null);
    deps.readRepo.findBranchNameById.mockResolvedValue('Branch A');
    await expect(harness.queryService.getProfile(ACTOR.userId)).rejects.toThrow(
      ManagerProfileNotFoundException,
    );

    deps.readRepo.findBranchNameById.mockRejectedValue(new Error('PG down'));
    await expect(harness.queryService.getProfile(ACTOR.userId)).rejects.toThrow(
      ManagerProfileQueryFailedException,
    );
  });

  it('sanitizes HTML and normalizes phone on updateProfile, rejecting invalid sanitized name/phone', async () => {
    const { deps, harness } = buildHarness();
    await expect(
      harness.orchestrator.updateProfile(
        ACTOR,
        { name: '<b>x</b>', phone: '+919876543210' },
        PROFILE_SECURITY_SEED_IDS.IDEMPOTENCY_KEY,
      ),
    ).rejects.toThrow(ManagerProfileInvalidNameException);

    await expect(
      harness.orchestrator.updateProfile(
        ACTOR,
        { name: 'Vikram Singh', phone: '+91 98765-43210-12345-67890' },
        PROFILE_SECURITY_SEED_IDS.IDEMPOTENCY_KEY,
      ),
    ).rejects.toThrow(ManagerProfileInvalidPhoneException);

    deps.writeRepo.updateProfile.mockResolvedValue('2026-01-01T00:00:00.000Z');
    deps.readRepo.findProfileByUserAndScope.mockResolvedValue({
      id: ACTOR.userId,
      full_name: 'Vikram Rao',
      email: 'vikram.manager@gym.com',
      phone: '+919876543210',
      role: UserRole.MANAGER,
      created_at: new Date('2023-01-15T10:00:00.000Z'),
    });
    deps.readRepo.findBranchNameById.mockResolvedValue('Koregaon Park Branch');

    const result = await harness.orchestrator.updateProfile(
      ACTOR,
      { name: '<b>Vikram Rao</b>', phone: '+91 98765-43210' },
      PROFILE_SECURITY_SEED_IDS.IDEMPOTENCY_KEY,
    );
    expect(result.statusCode).toBe(HttpStatus.OK);
    expect(deps.writeRepo.updateProfile).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ fullName: 'Vikram Rao', phone: '+919876543210' }),
    );
  });

  it('enforces confirmation match, current password check, unchanged check, and SHA-256 idempotency fingerprint', async () => {
    const { deps, harness } = buildHarness();
    const oldHash = await harness.cryptoService.hashPassword('OldSecret1!');
    deps.readRepo.findCredentialsByUserAndScope.mockResolvedValue({
      id: ACTOR.userId,
      password_hash: oldHash,
    });
    deps.writeRepo.updatePasswordAndRevokeOtherSessions.mockResolvedValue(2);

    await expect(
      harness.orchestrator.updatePassword(
        ACTOR,
        { currentPassword: 'OldSecret1!', newPassword: 'NewSecret1!', confirmPassword: 'Different1!' },
        PROFILE_SECURITY_SEED_IDS.IDEMPOTENCY_KEY,
      ),
    ).rejects.toThrow(ManagerProfilePasswordMismatchException);

    await expect(
      harness.orchestrator.updatePassword(
        ACTOR,
        { currentPassword: 'WrongPassword', newPassword: 'NewSecret1!', confirmPassword: 'NewSecret1!' },
        PROFILE_SECURITY_SEED_IDS.IDEMPOTENCY_KEY,
      ),
    ).rejects.toThrow(ManagerProfileInvalidPasswordException);

    await expect(
      harness.orchestrator.updatePassword(
        ACTOR,
        { currentPassword: 'OldSecret1!', newPassword: 'OldSecret1!', confirmPassword: 'OldSecret1!' },
        PROFILE_SECURITY_SEED_IDS.IDEMPOTENCY_KEY,
      ),
    ).rejects.toThrow(ManagerProfilePasswordUnchangedException);

    const res = await harness.orchestrator.updatePassword(
      ACTOR,
      { currentPassword: 'OldSecret1!', newPassword: 'NewSecret1!', confirmPassword: 'NewSecret1!' },
      PROFILE_SECURITY_SEED_IDS.IDEMPOTENCY_KEY,
    );
    expect(res.body.data).toEqual({ updated: true, revokedOtherSessions: 2 });
    const idempotencyArg = deps.idempotency.executeOnce.mock.calls.at(-1)?.[0] as { payload: Record<string, string> };
    expect(JSON.stringify(idempotencyArg.payload)).not.toContain('OldSecret1!');
    expect(JSON.stringify(idempotencyArg.payload)).not.toContain('NewSecret1!');
  });

  it('guards invalid created_at date in mapper without throwing RangeError', () => {
    const domain = mapProfileRowToDomain(
      {
        id: PROFILE_SECURITY_SEED_IDS.USER_ID,
        full_name: 'Vikram Singh',
        email: 'vikram.manager@gym.com',
        phone: '+919876543210',
        role: UserRole.MANAGER,
        created_at: 'invalid-date',
      },
      'Main Branch',
    );
    expect(domain.joinedAtIso).toBe('');
  });

  it('applies statement_timeout and always releases QueryRunner in profile read repository', async () => {
    const query = jest.fn(async (sql: string, _params?: unknown[]) => {
      if (sql.includes('FROM "branches"')) return [{ name: 'Main Branch' }];
      return [];
    });
    const connect = jest.fn(async () => undefined);
    const release = jest.fn(async () => undefined);
    const fakeDs = { createQueryRunner: () => ({ connect, query, release }) };
    const repo = new ManagerProfileAndSecurityReadRepository(
      { getDataSource: jest.fn(async () => fakeDs) } as unknown as MasterDataSourceProvider,
      { getCurrentTenantDataSource: jest.fn(async () => fakeDs) } as unknown as TenantDataSourceManagerService,
    );

    const branchName = await repo.findBranchNameById(PROFILE_SECURITY_SEED_IDS.GYM_ID, PROFILE_SECURITY_SEED_IDS.BRANCH_ID);
    expect(branchName).toBe('Main Branch');
    expect(connect).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]?.[0]).toContain('SET statement_timeout');
    expect(query.mock.calls[query.mock.calls.length - 1]?.[0]).toBe('RESET statement_timeout');
    expect(release).toHaveBeenCalledTimes(1);
  });
});
