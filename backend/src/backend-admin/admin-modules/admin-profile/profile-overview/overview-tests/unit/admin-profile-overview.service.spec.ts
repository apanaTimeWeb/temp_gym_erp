// RESPONSIBILITY: Unit tests for profile-overview fetch, masked RAG, profile update, password rotation, idempotency, and error mapping.
// FLOW: Jest -> ProfileOverviewHarness -> Query/Command Controllers & Services.

import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { RAG_RESPONSE_METADATA_KEY } from '@/core/decorators/rag-response.decorator';
import { AdminProfileOverviewQueryController } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-controllers/admin-profile-overview-query.controller';
import {
  AdminProfileQueryDto,
  UpdateAdminPasswordDto,
  UpdateAdminProfileDto,
} from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-dto/admin-profile-overview.dto';
import { buildProfileOverviewHarness } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-tests/harness/profile-overview.harness';

import type { ProfileOverviewHarness } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-tests/harness/profile-overview.harness';
import type { AdminProfileResult } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-types/admin-profile-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999991',
  role: UserRole.ADMIN,
  deviceSessionId: '55555555-5555-4555-8555-555555555551',
  permVersion: 1,
};

const ROW = {
  id: ACTOR.userId,
  fullName: 'Aarav Mehta',
  email: 'aarav@gym.local',
  phone: '+91 9876543210',
  role: 'ADMIN',
  branchId: '11111111-1111-4111-8111-111111111111',
  createdAt: new Date('2026-01-10T06:00:00.000Z'),
};

describe('AdminProfileOverview Controllers & Services', () => {
  let harness: ProfileOverviewHarness;

  beforeEach(async () => {
    harness = await buildProfileOverviewHarness();
    harness.readRepo.findProfileByUserAndGym.mockResolvedValue(ROW);
    harness.writeRepo.updateProfile.mockResolvedValue({ ...ROW, fullName: 'Aarav M.', phone: '+91 9876500000' });
  });

  it('fetches profile, caches hit, and masks email/phone in ?format=rag', async () => {
    const result = (await harness.queryController.fetchProfile(ACTOR, {})) as AdminProfileResult;
    expect(result.success).toBe(true);
    expect(result.data.name).toBe('Aarav Mehta');
    expect(result.data.avatarInitial).toBe('A');
    expect(result.data.branchName).toBe('Downtown Main');

    const mapper = Reflect.getMetadata(
      RAG_RESPONSE_METADATA_KEY,
      AdminProfileOverviewQueryController.prototype.fetchProfile,
    ) as ((payload: unknown) => string) | undefined;
    expect(typeof mapper).toBe('function');

    harness.redisCache.get.mockResolvedValueOnce({ status: 'HIT', value: result });
    const md = (await harness.queryController.fetchProfile(ACTOR, { format: 'rag' })) as string;
    expect(md).not.toContain('aarav@gym.local');
    expect(md).not.toContain('9876543210');
    expect(mapper?.(md)).toBe(md);
    expect(harness.readRepo.findProfileByUserAndGym).toHaveBeenCalledTimes(1);
  });

  it('updates profile atomically and invalidates cache after commit', async () => {
    const res = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    const result = await harness.commandController.updateProfile(
      ACTOR,
      { name: 'Aarav M.', phone: '+91 9876500000' },
      '123e4567-e89b-42d3-a456-426614174000',
      undefined,
      res,
    );
    expect(result.success).toBe(true);
    expect(result.data.name).toBe('Aarav M.');
    expect(harness.redisCache.delMany).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid phone digit count with 400', async () => {
    await expect(
      harness.orchestrator.updateProfile(ACTOR, { name: 'Aarav', phone: '12-34' }, '123e4567-e89b-42d3-a456-426614174001'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rotates password with scrypt verification, revokes other sessions, and returns data: null', async () => {
    const storedHash = await harness.crypto.hashPassword('OldPass@123');
    harness.readRepo.findCredentialsByUserAndGym.mockResolvedValue({ id: ACTOR.userId, passwordHash: storedHash });
    const res = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;

    const result = await harness.commandController.updatePassword(
      ACTOR,
      { currentPassword: 'OldPass@123', newPassword: 'NewPass@456', confirmPassword: 'NewPass@456' },
      '123e4567-e89b-42d3-a456-426614174002',
      undefined,
      res,
    );
    expect(result.success).toBe(true);
    expect(result.data).toBeNull();
    expect(harness.writeRepo.updatePasswordAndRevokeOtherSessions).toHaveBeenCalledTimes(1);
  });

  it('rejects mismatched, wrong, and unchanged passwords with 400', async () => {
    const storedHash = await harness.crypto.hashPassword('OldPass@123');
    harness.readRepo.findCredentialsByUserAndGym.mockResolvedValue({ id: ACTOR.userId, passwordHash: storedHash });

    await expect(
      harness.orchestrator.updatePassword(ACTOR, { currentPassword: 'OldPass@123', newPassword: 'NewPass@456', confirmPassword: 'Different@789' }, '123e4567-e89b-42d3-a456-426614174003'),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      harness.orchestrator.updatePassword(ACTOR, { currentPassword: 'Wrong@123', newPassword: 'NewPass@456', confirmPassword: 'NewPass@456' }, '123e4567-e89b-42d3-a456-426614174004'),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      harness.orchestrator.updatePassword(ACTOR, { currentPassword: 'OldPass@123', newPassword: 'OldPass@123', confirmPassword: 'OldPass@123' }, '123e4567-e89b-42d3-a456-426614174005'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects unauthenticated requests with 401, missing account with 404, and maps DB errors to safe 500', async () => {
    const res = { setHeader: jest.fn(), status: jest.fn() } as unknown as Response;
    await expect(harness.queryController.fetchProfile(undefined, {})).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(harness.commandController.updateProfile(undefined, { name: 'A B', phone: '+91 9876543210' }, undefined, undefined, res)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(harness.commandController.updatePassword(undefined, { currentPassword: 'a', newPassword: 'Password1', confirmPassword: 'Password1' }, undefined, undefined, res)).rejects.toBeInstanceOf(UnauthorizedException);

    harness.readRepo.findProfileByUserAndGym.mockResolvedValueOnce(null);
    await expect(harness.queryService.fetchProfile(ACTOR.userId, {})).rejects.toBeInstanceOf(NotFoundException);

    harness.readRepo.findProfileByUserAndGym.mockRejectedValueOnce(new Error('secret SQL leak'));
    await expect(harness.queryService.fetchProfile(ACTOR.userId, {})).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('validates AdminProfile DTOs with class-validator whitelist and forbidNonWhitelisted', async () => {
    const opts = { whitelist: true, forbidNonWhitelisted: true };

    const validQuery = plainToInstance(AdminProfileQueryDto, { format: 'rag' });
    expect(await validate(validQuery, opts)).toHaveLength(0);

    const validProfile = plainToInstance(UpdateAdminProfileDto, { name: ' Aarav Mehta ', phone: ' +91 9876543210 ' });
    expect(validProfile.name).toBe('Aarav Mehta');
    expect(await validate(validProfile, opts)).toHaveLength(0);

    const invalidProfile = plainToInstance(UpdateAdminProfileDto, { name: 'A', phone: 'bad-phone', role: 'SUPERADMIN' });
    expect((await validate(invalidProfile, opts)).map((e) => e.property).sort()).toEqual(['name', 'phone', 'role']);

    const invalidPw = plainToInstance(UpdateAdminPasswordDto, { currentPassword: '', newPassword: 'short', confirmPassword: 'short', extra: 'x' });
    expect((await validate(invalidPw, opts)).map((e) => e.property).sort()).toEqual(['confirmPassword', 'currentPassword', 'extra', 'newPassword']);
  });
});
