// RESPONSIBILITY: Unit tests for account-profile-overview orchestrator, mapper, and PII-masked RAG projection (Rules 35, 46, 89, 101, 103, 117).
// FLOW: Isolated harness -> verifies GET, PATCH sanitization/idempotency, 202 export outbox, 404/400 errors, and masked RAG markdown.

import { HttpStatus } from '@nestjs/common';

import {
  SuperadminAccountProfileInvalidNameException,
  SuperadminAccountProfileInvalidPhoneException,
  SuperadminAccountProfileNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-exceptions/superadmin-account-profile-overview.exceptions';
import { mapSuperadminAccountProfileToRag } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-mappers/superadmin-account-profile-overview-rag.mapper';
import { SuperadminAccountProfileOverviewOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-services/superadmin-account-profile-overview-orchestrator.service';
import { createAccountProfileOverviewTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-tests/harness/account-profile-overview.harness';
import { buildAccountProfileRowSeed } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-tests/harness/account-profile-overview.seed';

import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

const USER_ID = '550e8400-e29b-41d4-a716-446655440910';
const IDEM_KEY = '550e8400-e29b-41d4-a716-446655440920';

describe('SuperadminAccountProfileOverviewOrchestratorService', () => {
  it('returns mapped profile omitting null optional avatarUrl and falls back lastLoginAt to createdAt', async () => {
    const moduleRef = await createAccountProfileOverviewTestHarness({
      readRepo: {
        findProfileByUserId: jest
          .fn()
          .mockResolvedValue(buildAccountProfileRowSeed({ last_login_at: null, avatar_url: null })),
      },
      writeRepo: {},
    });
    const service = moduleRef.get(SuperadminAccountProfileOverviewOrchestratorService);

    const profile = await service.getProfile(USER_ID);
    expect(profile.role).toBe('SUPERADMIN');
    expect(profile.lastLoginAt).toBe('2026-01-01T00:00:00.000Z');
    expect(profile).not.toHaveProperty('avatarUrl');
  });

  it('throws 404 when profile is missing or inactive', async () => {
    const moduleRef = await createAccountProfileOverviewTestHarness({
      readRepo: { findProfileByUserId: jest.fn().mockResolvedValue(null) },
      writeRepo: {},
    });
    const service = moduleRef.get(SuperadminAccountProfileOverviewOrchestratorService);

    await expect(service.getProfile(USER_ID)).rejects.toThrow(
      SuperadminAccountProfileNotFoundException,
    );
  });

  it('sanitizes inputs before idempotency hashing, updates profile atomically, and returns 200 envelope', async () => {
    const updateProfile = jest.fn().mockResolvedValue(undefined);
    const executeOnce = jest.fn(async (_input: unknown, action: () => Promise<unknown>) => ({
      replayed: false,
      ...((await action()) as { statusCode: number; body: Record<string, unknown> }),
    }));
    const moduleRef = await createAccountProfileOverviewTestHarness({
      readRepo: {
        findProfileByUserId: jest
          .fn()
          .mockResolvedValue(buildAccountProfileRowSeed({ full_name: 'Aarav', language: 'hi' })),
      },
      writeRepo: { updateProfile },
      idempotency: { executeOnce: executeOnce as unknown as IdempotencyService['executeOnce'] },
    });
    const service = moduleRef.get(SuperadminAccountProfileOverviewOrchestratorService);

    const result = await service.updateProfile(
      USER_ID,
      { name: '  <b>Aarav</b>  ', phone: ' +91 98765 43210 ', timezone: 'UTC', language: 'hi' },
      IDEM_KEY,
    );

    expect(result.statusCode).toBe(HttpStatus.OK);
    expect(result.body.success).toBe(true);
    expect(result.body).not.toHaveProperty('statusCode');
    expect(executeOnce).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: { name: 'Aarav', phone: '+919876543210', timezone: 'UTC', language: 'hi' },
      }),
      expect.any(Function),
    );
    expect(updateProfile).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ name: 'Aarav', phone: '+919876543210', language: 'hi' }),
    );
  });

  it('rejects name shorter than 2 chars after markup stripping or invalid phone digit count', async () => {
    const updateProfile = jest.fn();
    const moduleRef = await createAccountProfileOverviewTestHarness({
      readRepo: {},
      writeRepo: { updateProfile },
    });
    const service = moduleRef.get(SuperadminAccountProfileOverviewOrchestratorService);

    await expect(
      service.updateProfile(USER_ID, { name: '<b>x</b>', phone: '9876543210' }, IDEM_KEY),
    ).rejects.toThrow(SuperadminAccountProfileInvalidNameException);

    await expect(
      service.updateProfile(USER_ID, { name: 'Valid Name', phone: '12345' }, IDEM_KEY),
    ).rejects.toThrow(SuperadminAccountProfileInvalidPhoneException);
    expect(updateProfile).not.toHaveBeenCalled();
  });

  it('queues async full-data export atomically and returns 202 Accepted with data: null', async () => {
    const enqueueDataExportRequest = jest.fn().mockResolvedValue(undefined);
    const moduleRef = await createAccountProfileOverviewTestHarness({
      readRepo: {},
      writeRepo: { enqueueDataExportRequest },
    });
    const service = moduleRef.get(SuperadminAccountProfileOverviewOrchestratorService);

    const result = await service.requestFullDataExport(USER_ID, IDEM_KEY);
    expect(result.statusCode).toBe(HttpStatus.ACCEPTED);
    expect(result.body.success).toBe(true);
    expect(result.body.data).toBeNull();
    expect(result.body).not.toHaveProperty('statusCode');
    expect(enqueueDataExportRequest).toHaveBeenCalledTimes(1);
  });

  it('masks email and phone in RAG markdown output', () => {
    const md = mapSuperadminAccountProfileToRag({
      id: USER_ID,
      name: 'Aarav Rao',
      email: 'superadmin@demo.gym',
      phone: '+919876543210',
      timezone: 'Asia/Kolkata',
      language: 'en',
      role: 'SUPERADMIN',
      lastLoginAt: '2026-12-23T09:00:00.000Z',
      createdAt: '2026-01-01T00:00:00.000Z',
      twoFactorEnabled: true,
    });
    expect(md).toContain('s***@demo.gym');
    expect(md).toContain('***10');
    expect(md).not.toContain('superadmin@demo.gym');
    expect(md).not.toContain('9876543210');
  });
});
