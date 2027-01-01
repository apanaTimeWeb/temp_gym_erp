// RESPONSIBILITY: Unit regression tests verifying tenant/recipient isolation, pagination, honest type filtering, outbox/audit, and idempotency replay (Rule 101).
// FLOW: Standalone harness -> QueryService / Orchestrator / CommandController -> asserted SQL, events, and envelopes.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import {
  TRAINER_NOTIFICATIONS_ERROR_CODES,
  TRAINER_NOTIFICATIONS_EVENTS,
  TRAINER_NOTIFICATIONS_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-constants/trainer-account-notifications.constants';
import { TrainerAccountNotificationsCommandController } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-controllers/trainer-account-notifications-command.controller';
import { TrainerAccountNotificationsQueryController } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-controllers/trainer-account-notifications-query.controller';
import {
  TrainerAccountNotificationsNotFoundException,
  TrainerAccountNotificationsUnauthenticatedException,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-exceptions/trainer-account-notifications.exceptions';
import { TrainerAccountNotificationsOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-services/trainer-account-notifications-orchestrator.service';
import { TrainerAccountNotificationsQueryService } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-services/trainer-account-notifications-query.service';
import { createAccountNotificationsTestHarness } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-tests/harness/account-notifications.harness';
import {
  HARNESS_NOTIF_BRANCH_ID,
  HARNESS_NOTIF_GYM_ID,
  HARNESS_NOTIF_ID_1,
  HARNESS_NOTIF_USER_ID,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-tests/harness/account-notifications.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type {
  IdempotencyExecutionInput,
  IdempotencyResult,
} from '@/infrastructure/redis/idempotency.service';
import type { Response } from 'express';

const TEST_REQUEST_ID = '550e8400-e29b-41d4-a716-4466554400aa';
const TEST_IDEMPOTENCY_KEY = '550e8400-e29b-41d4-a716-4466554400bb';

const TEST_ACTOR: AuthenticatedActor = {
  userId: HARNESS_NOTIF_USER_ID,
  role: UserRole.TRAINER,
  deviceSessionId: '44444444-4444-4444-8444-444444444444',
  permVersion: 1,
};

interface HarnessContext {
  queryService: TrainerAccountNotificationsQueryService;
  orchestrator: TrainerAccountNotificationsOrchestratorService;
  queryController: TrainerAccountNotificationsQueryController;
  commandController: TrainerAccountNotificationsCommandController;
  readQueryMock: jest.Mock;
  txQueryMock: jest.Mock;
  insertMock: jest.Mock;
}

async function buildHarness(replayed = false): Promise<HarnessContext> {
  const readQueryMock = jest.fn();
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

  const moduleRef = await createAccountNotificationsTestHarness({
    tenantDbManager: {
      getCurrentTenantDataSource: jest.fn().mockResolvedValue({ manager: { query: readQueryMock } }),
    },
    tenantContext: {
      getGymId: jest.fn(() => HARNESS_NOTIF_GYM_ID),
      getTenantScope: jest.fn(() => ({
        gymId: HARNESS_NOTIF_GYM_ID,
        branchId: HARNESS_NOTIF_BRANCH_ID,
      })),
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
    queryService: moduleRef.get(TrainerAccountNotificationsQueryService),
    orchestrator: moduleRef.get(TrainerAccountNotificationsOrchestratorService),
    queryController: moduleRef.get(TrainerAccountNotificationsQueryController),
    commandController: moduleRef.get(TrainerAccountNotificationsCommandController),
    readQueryMock,
    txQueryMock,
    insertMock,
  };
}

describe('TrainerAccountNotifications — Service & Orchestrator', () => {
  it('lists scoped paginated notifications with canonical PaginationMeta', async () => {
    const ctx = await buildHarness();
    ctx.readQueryMock
      .mockResolvedValueOnce([{ total: 1 }])
      .mockResolvedValueOnce([
        {
          id: HARNESS_NOTIF_ID_1,
          title: 'PT Session Reminder',
          body: 'You have a PT session at 2:00 PM.',
          severity: 'INFO',
          created_at: '2026-12-28T08:00:00.000Z',
          read_at: null,
        },
      ]);

    const result = await ctx.queryService.listNotifications(HARNESS_NOTIF_USER_ID, {
      page: 1,
      limit: 20,
      filter: 'unread',
      type: 'ALL',
      search: '<b>PT</b>',
      format: 'json',
    });

    expect(result.meta).toEqual({
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
    expect(result.data.notifications[0]).toEqual({
      id: HARNESS_NOTIF_ID_1,
      text: 'PT Session Reminder — You have a PT session at 2:00 PM.',
      time: '2026-12-28T08:00:00.000Z',
      unread: true,
      type: 'SYSTEM',
      metadata: { severity: 'INFO' },
    });
    expect(ctx.readQueryMock).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('recipient_user_id'),
      [HARNESS_NOTIF_GYM_ID, HARNESS_NOTIF_BRANCH_ID, HARNESS_NOTIF_USER_ID, '%PT%'],
    );
  });

  it('escapes PostgreSQL ILIKE wildcard characters in search input', async () => {
    const ctx = await buildHarness();
    ctx.readQueryMock.mockResolvedValueOnce([{ total: 0 }]);

    const result = await ctx.queryService.listNotifications(HARNESS_NOTIF_USER_ID, {
      page: 1,
      limit: 20,
      filter: 'all',
      type: 'ALL',
      search: '100%_plan\\',
      format: 'json',
    });

    expect(result.data).toEqual({ notifications: [], total: 0 });
    expect(ctx.readQueryMock).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining("ESCAPE '\\'"),
      [HARNESS_NOTIF_GYM_ID, HARNESS_NOTIF_BRANCH_ID, HARNESS_NOTIF_USER_ID, '%100\\%\\_plan\\\\%'],
    );
  });

  it('returns honest empty list for unmapped category types (MEMBER/WORKOUT/ATTENDANCE)', async () => {
    const ctx = await buildHarness();
    const result = await ctx.queryService.listNotifications(HARNESS_NOTIF_USER_ID, {
      page: 1,
      limit: 20,
      filter: 'all',
      type: 'WORKOUT',
      format: 'json',
    });
    expect(result.data).toEqual({ notifications: [], total: 0 });
    expect(result.meta.totalPages).toBe(0);
    expect(ctx.readQueryMock).not.toHaveBeenCalled();
  });

  it('marks unread notification read, writes outbox + audit, and sets X-Cache: IDEMPOTENCY_HIT on replay', async () => {
    const ctx = await buildHarness(true);
    const unreadRow = {
      id: HARNESS_NOTIF_ID_1,
      title: 'PT Session',
      body: 'Starts soon.',
      severity: 'INFO',
      created_at: '2026-12-28T08:00:00.000Z',
      read_at: null,
    };
    const readRow = { ...unreadRow, read_at: '2026-12-28T09:00:00.000Z' };
    ctx.txQueryMock.mockResolvedValueOnce([unreadRow]).mockResolvedValueOnce([readRow]);

    const resStub = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    const envelope = await ctx.commandController.markRead(
      TEST_ACTOR,
      HARNESS_NOTIF_ID_1,
      TEST_IDEMPOTENCY_KEY,
      undefined,
      resStub,
    );

    expect(envelope.success).toBe(true);
    expect(envelope.message).toBe(TRAINER_NOTIFICATIONS_MESSAGES.MARKED_READ);
    expect(envelope.data.unread).toBe(false);
    expect(resStub.status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(resStub.setHeader).toHaveBeenCalledWith(
      HTTP_HEADERS.X_CACHE,
      CACHE_HEADER_VALUES.IDEMPOTENCY_HIT,
    );
    expect(ctx.insertMock).toHaveBeenCalledTimes(2);
    expect((ctx.insertMock.mock.calls[0]?.[0] as Record<string, unknown>)['eventName']).toBe(
      TRAINER_NOTIFICATIONS_EVENTS.READ,
    );
  });

  it('throws 404 when marking another user or missing notification read', async () => {
    const ctx = await buildHarness();
    ctx.txQueryMock.mockResolvedValueOnce([]);
    await expect(
      ctx.orchestrator.markRead(TEST_ACTOR, HARNESS_NOTIF_ID_1, TEST_IDEMPOTENCY_KEY),
    ).rejects.toThrow(TrainerAccountNotificationsNotFoundException);
    expect(ctx.insertMock).not.toHaveBeenCalled();
  });

  it('marks all unread notifications read and returns data: null', async () => {
    const ctx = await buildHarness();
    ctx.txQueryMock.mockResolvedValueOnce([{ id: HARNESS_NOTIF_ID_1 }]);

    const resStub = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    const envelope = await ctx.commandController.markAllRead(
      TEST_ACTOR,
      TEST_IDEMPOTENCY_KEY,
      undefined,
      resStub,
    );

    expect(envelope).toEqual({
      success: true,
      message: TRAINER_NOTIFICATIONS_MESSAGES.MARKED_ALL_READ,
      data: null,
      requestId: TEST_REQUEST_ID,
    });
    expect((ctx.insertMock.mock.calls[0]?.[0] as Record<string, unknown>)['eventName']).toBe(
      TRAINER_NOTIFICATIONS_EVENTS.READ_ALL,
    );
  });

  it('rejects unauthenticated access with 401 TRAINER_NOTIFICATIONS.AUTH.REQUIRED', async () => {
    const ctx = await buildHarness();
    await expect(
      ctx.queryController.listNotifications(undefined, {
        page: 1,
        limit: 20,
        filter: 'all',
        type: 'ALL',
        format: 'json',
      }),
    ).rejects.toMatchObject({
      errorCode: TRAINER_NOTIFICATIONS_ERROR_CODES.UNAUTHENTICATED,
    });
    await expect(
      ctx.queryController.listNotifications(undefined, {
        page: 1,
        limit: 20,
        filter: 'all',
        type: 'ALL',
        format: 'json',
      }),
    ).rejects.toThrow(TrainerAccountNotificationsUnauthenticatedException);
  });
});
