// RESPONSIBILITY: Unit regression tests verifying password rotation, session revocation, anti-enumeration, idempotency redaction, and RBAC/tenant safety (Rule 101).
// FLOW: Standalone harness -> QueryService / Orchestrator / CommandController -> asserted SQL, outbox, audit, and response envelopes.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import {
  TRAINER_SECURITY_ERROR_CODES,
  TRAINER_SECURITY_EVENTS,
  TRAINER_SECURITY_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-constants/trainer-account-security.constants';
import { TrainerAccountSecurityCommandController } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-controllers/trainer-account-security-command.controller';
import {
  TrainerAccountSecurityInvalidPasswordException,
  TrainerAccountSecurityNotFoundException,
  TrainerAccountSecurityPasswordMismatchException,
  TrainerAccountSecurityPasswordUnchangedException,
  TrainerAccountSecurityUnauthenticatedException,
} from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-exceptions/trainer-account-security.exceptions';
import { TrainerAccountSecurityCryptoService } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-services/trainer-account-security-crypto.service';
import { TrainerAccountSecurityOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-services/trainer-account-security-orchestrator.service';
import { TrainerAccountSecurityQueryService } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-services/trainer-account-security-query.service';
import {
  createAccountSecurityTestHarness,
} from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-tests/harness/account-security.harness';
import {
  HARNESS_BRANCH_ID,
  HARNESS_CURRENT_SESSION_ID,
  HARNESS_GYM_ID,
  HARNESS_OTHER_SESSION_ID,
  HARNESS_TRAINER_USER_ID,
} from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-tests/harness/account-security.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type {
  IdempotencyExecutionInput,
  IdempotencyResult,
} from '@/infrastructure/redis/idempotency.service';
import type { Response } from 'express';

const TEST_REQUEST_ID = '550e8400-e29b-41d4-a716-446655440099';
const TEST_IDEMPOTENCY_KEY = '550e8400-e29b-41d4-a716-4466554400aa';

const TEST_ACTOR: AuthenticatedActor = {
  userId: HARNESS_TRAINER_USER_ID,
  role: UserRole.TRAINER,
  deviceSessionId: HARNESS_CURRENT_SESSION_ID,
  permVersion: 1,
};

interface HarnessContext {
  queryService: TrainerAccountSecurityQueryService;
  orchestrator: TrainerAccountSecurityOrchestratorService;
  commandController: TrainerAccountSecurityCommandController;
  cryptoService: TrainerAccountSecurityCryptoService;
  masterQueryMock: jest.Mock;
  txQueryMock: jest.Mock;
  insertMock: jest.Mock;
  idempotencyMock: jest.Mock;
}

async function buildHarness(replayed = false): Promise<HarnessContext> {
  const masterQueryMock = jest.fn();
  const txQueryMock = jest.fn();
  const insertMock = jest.fn().mockResolvedValue(undefined);
  const idempotencyMock = jest.fn(
    async <T extends Record<string, unknown>>(
      _input: IdempotencyExecutionInput,
      action: () => Promise<{ statusCode: number; body: T }>,
    ): Promise<IdempotencyResult<T>> => {
      const result = await action();
      return { replayed, statusCode: result.statusCode, body: result.body };
    },
  );

  const txManager = {
    query: txQueryMock,
    getRepository: jest.fn(() => ({ insert: insertMock })),
  };

  const moduleRef = await createAccountSecurityTestHarness({
    masterDb: {
      getDataSource: jest.fn().mockResolvedValue({ query: masterQueryMock }),
    },
    tenantContext: {
      getGymId: jest.fn(() => HARNESS_GYM_ID),
      getTenantScope: jest.fn(() => ({ gymId: HARNESS_GYM_ID, branchId: HARNESS_BRANCH_ID })),
      getRequestId: jest.fn(() => TEST_REQUEST_ID),
    },
    unitOfWork: {
      execute: (async <T>(
        _ds: unknown,
        work: (session: { manager: unknown; onAfterCommit: () => void }) => Promise<T>,
      ): Promise<T> =>
        work({
          manager: txManager,
          onAfterCommit: jest.fn(),
        })) as never,
    },
    idempotency: { executeOnce: idempotencyMock as never },
  });

  return {
    queryService: moduleRef.get(TrainerAccountSecurityQueryService),
    orchestrator: moduleRef.get(TrainerAccountSecurityOrchestratorService),
    commandController: moduleRef.get(TrainerAccountSecurityCommandController),
    cryptoService: moduleRef.get(TrainerAccountSecurityCryptoService),
    masterQueryMock,
    txQueryMock,
    insertMock,
    idempotencyMock,
  };
}

describe('TrainerAccountSecurity — Service & Orchestrator', () => {
  it('returns sanitized security posture without password hash', async () => {
    const ctx = await buildHarness();
    ctx.masterQueryMock.mockResolvedValueOnce([
      {
        id: HARNESS_TRAINER_USER_ID,
        email: 'trainer@example.com',
        mfa_enabled: false,
        is_active: true,
        updated_at: '2026-12-28T09:00:00.000Z',
        active_session_count: '2',
      },
    ]);

    const posture = await ctx.queryService.getSecurityPosture(HARNESS_TRAINER_USER_ID);
    expect(posture).toEqual({
      id: HARNESS_TRAINER_USER_ID,
      email: 'trainer@example.com',
      mfaEnabled: false,
      accountActive: true,
      activeSessionCount: 2,
      passwordLastUpdatedAt: '2026-12-28T09:00:00.000Z',
    });
    expect(ctx.masterQueryMock).toHaveBeenCalledWith(
      expect.stringContaining('::auth_user_role_enum'),
      [HARNESS_TRAINER_USER_ID, HARNESS_GYM_ID, HARNESS_BRANCH_ID, UserRole.TRAINER],
    );
    expect(ctx.masterQueryMock).toHaveBeenCalledWith(
      expect.not.stringContaining('password_hash'),
      [HARNESS_TRAINER_USER_ID, HARNESS_GYM_ID, HARNESS_BRANCH_ID, UserRole.TRAINER],
    );
  });

  it('throws 404 when security posture account is absent in tenant scope', async () => {
    const ctx = await buildHarness();
    ctx.masterQueryMock.mockResolvedValueOnce([]);
    await expect(ctx.queryService.getSecurityPosture(HARNESS_TRAINER_USER_ID)).rejects.toThrow(
      TrainerAccountSecurityNotFoundException,
    );
  });

  it('rotates password, revokes other sessions/tokens/push, logs redacted audit/outbox, and returns data: null', async () => {
    const ctx = await buildHarness(true);
    const oldHash = await ctx.cryptoService.hashPassword('OldPass!123');

    ctx.masterQueryMock.mockResolvedValueOnce([{ id: HARNESS_TRAINER_USER_ID, password_hash: oldHash }]);
    ctx.txQueryMock
      .mockResolvedValueOnce([{ id: HARNESS_TRAINER_USER_ID }])
      .mockResolvedValueOnce([{ id: HARNESS_OTHER_SESSION_ID }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);

    const resStub = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    const envelope = await ctx.commandController.updatePassword(
      TEST_ACTOR,
      { currentPassword: 'OldPass!123', newPassword: 'NewStrong!456' },
      TEST_IDEMPOTENCY_KEY,
      undefined,
      resStub,
    );

    expect(envelope).toEqual({
      success: true,
      message: TRAINER_SECURITY_MESSAGES.PASSWORD_UPDATED,
      data: null,
      requestId: TEST_REQUEST_ID,
    });
    expect(resStub.status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(resStub.setHeader).toHaveBeenCalledWith(
      HTTP_HEADERS.X_CACHE,
      CACHE_HEADER_VALUES.IDEMPOTENCY_HIT,
    );

    const idempotencyCall = ctx.idempotencyMock.mock.calls[0]?.[0] as IdempotencyExecutionInput;
    expect(JSON.stringify(idempotencyCall.payload)).not.toContain('OldPass!123');
    expect(JSON.stringify(idempotencyCall.payload)).not.toContain('NewStrong!456');

    expect(ctx.txQueryMock).toHaveBeenCalledTimes(4);
    expect(String(ctx.txQueryMock.mock.calls[0]?.[0])).toContain('::auth_user_role_enum');
    expect(ctx.insertMock).toHaveBeenCalledTimes(2);
    const outboxInsert = ctx.insertMock.mock.calls[0]?.[0] as Record<string, unknown>;
    const auditInsert = ctx.insertMock.mock.calls[1]?.[0] as Record<string, unknown>;
    expect(outboxInsert['eventName']).toBe(TRAINER_SECURITY_EVENTS.PASSWORD_UPDATED);
    expect(auditInsert['newValue']).toEqual({ passwordChanged: true, revokedOtherSessions: 1 });
    expect(JSON.stringify(auditInsert)).not.toContain('NewStrong!456');
  });

  it('rejects wrong current password with 401 without running DB transaction', async () => {
    const ctx = await buildHarness();
    const realHash = await ctx.cryptoService.hashPassword('CorrectPass!123');
    ctx.masterQueryMock.mockResolvedValueOnce([{ id: HARNESS_TRAINER_USER_ID, password_hash: realHash }]);

    await expect(
      ctx.orchestrator.updatePassword(
        TEST_ACTOR,
        { currentPassword: 'WrongPass!999', newPassword: 'NewStrong!456' },
        TEST_IDEMPOTENCY_KEY,
      ),
    ).rejects.toThrow(TrainerAccountSecurityInvalidPasswordException);
    expect(ctx.txQueryMock).not.toHaveBeenCalled();
  });

  it('rejects missing account with 404 after running anti-enumeration dummy scrypt verification', async () => {
    const ctx = await buildHarness();
    const verifySpy = jest.spyOn(ctx.cryptoService, 'verifyPassword');
    ctx.masterQueryMock.mockResolvedValueOnce([]);

    await expect(
      ctx.orchestrator.updatePassword(
        TEST_ACTOR,
        { currentPassword: 'OldPass!123', newPassword: 'NewStrong!456' },
        TEST_IDEMPOTENCY_KEY,
      ),
    ).rejects.toThrow(TrainerAccountSecurityNotFoundException);
    expect(verifySpy).toHaveBeenCalledTimes(1);
    expect(ctx.txQueryMock).not.toHaveBeenCalled();
  });

  it('rejects unchanged password and confirmPassword mismatch with 400', async () => {
    const ctx = await buildHarness();
    await expect(
      ctx.orchestrator.updatePassword(
        TEST_ACTOR,
        { currentPassword: 'SamePassword!1', newPassword: 'SamePassword!1' },
        TEST_IDEMPOTENCY_KEY,
      ),
    ).rejects.toThrow(TrainerAccountSecurityPasswordUnchangedException);

    await expect(
      ctx.orchestrator.updatePassword(
        TEST_ACTOR,
        {
          currentPassword: 'OldPassword!1',
          newPassword: 'NewPassword!1',
          confirmPassword: 'OtherPassword!2',
        },
        TEST_IDEMPOTENCY_KEY,
      ),
    ).rejects.toThrow(TrainerAccountSecurityPasswordMismatchException);
  });

  it('rejects missing actor with 401 TRAINER_SECURITY.AUTH.REQUIRED', async () => {
    const ctx = await buildHarness();
    const resStub = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    await expect(
      ctx.commandController.updatePassword(
        undefined,
        { currentPassword: 'OldPassword!1', newPassword: 'NewPassword!1' },
        TEST_IDEMPOTENCY_KEY,
        undefined,
        resStub,
      ),
    ).rejects.toMatchObject({
      errorCode: TRAINER_SECURITY_ERROR_CODES.UNAUTHENTICATED,
    });
    await expect(
      ctx.commandController.updatePassword(
        undefined,
        { currentPassword: 'OldPassword!1', newPassword: 'NewPassword!1' },
        TEST_IDEMPOTENCY_KEY,
        undefined,
        resStub,
      ),
    ).rejects.toThrow(TrainerAccountSecurityUnauthenticatedException);
  });
});
