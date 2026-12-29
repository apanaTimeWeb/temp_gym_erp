// RESPONSIBILITY: Unit tests verifying severity mapping, recipient isolation, invalid UUID 400, 404 cross-user denial, soft-delete, outbox events, and cache bump.
// FLOW: Jest -> notifications-inbox harness -> zero live PG/Redis required.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { MANAGER_NOTIFS_INBOX_EVENTS } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-constants/manager-notifications-inbox-events.constants';
import {
  priorityToSeverity,
  severityToPriority,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-domain/manager-notifications-inbox.domain';
import {
  NotifsInboxInvalidIdException,
  NotifsInboxNotFoundException,
  NotifsInboxQueryFailedException,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-exceptions/manager-notifications-inbox.exceptions';
import {
  mapNotifsInboxKpisToRag,
  mapNotifsInboxListToRag,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-mappers/manager-notifications-inbox-rag.mapper';
import {
  toNotifInboxKpiWire,
  toNotifInboxWire,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-mappers/manager-notifications-inbox.mapper';
import { ManagerNotifsInboxReadRepository } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-repositories/manager-notifications-inbox-read.repository';
import { NOTIFS_INBOX_SEED_IDS } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-tests/fixtures/manager-notifications-inbox-mock-scenarios';
import {
  createNotifsInboxTestHarness,
  type NotifsInboxHarnessDeps,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-tests/harness/notifications-inbox.harness';

import type { NotifsInboxListQueryDto } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-dto/manager-notifications-inbox-query.dto';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: NOTIFS_INBOX_SEED_IDS.ACTOR_ID,
  role: UserRole.MANAGER,
  deviceSessionId: NOTIFS_INBOX_SEED_IDS.DEVICE_SESSION_ID,
  permVersion: 1,
};

function buildDeps(): NotifsInboxHarnessDeps {
  return {
    tenantContext: {
      getGymId: jest.fn(() => NOTIFS_INBOX_SEED_IDS.GYM_ID),
      getBranchId: jest.fn(() => NOTIFS_INBOX_SEED_IDS.BRANCH_ID),
      getRequestId: jest.fn(() => NOTIFS_INBOX_SEED_IDS.REQUEST_ID),
    },
    tenantDbManager: {
      getCurrentTenantDataSource: jest.fn(async () => ({ manager: {} } as never)),
    },
    unitOfWork: {
      execute: jest.fn(async (_ds: unknown, work: (s: { manager: unknown; onAfterCommit: (hook: () => Promise<void> | void) => void }) => Promise<unknown>) => {
        const localHooks: Array<() => Promise<void> | void> = [];
        const result = await work({
          manager: {},
          onAfterCommit: (hook) => {
            localHooks.push(hook);
          },
        });
        for (const hook of localHooks) await hook();
        return result;
      }),
    },
    idempotency: {
      executeOnce: jest.fn(async (_input: unknown, action: () => Promise<{ statusCode: number; body: Record<string, unknown> }>) => ({
        replayed: false,
        ...(await action()),
      })),
    },
    redisCache: {
      buildKey: jest.fn((ns: string, scope: string, id: string) => `${ns}:${scope}:${id}`),
      get: jest.fn(async () => ({ status: 'MISS' as const, value: null })),
      set: jest.fn(async () => undefined),
    },
    readRepo: {
      findNotifications: jest.fn(async () => ({ rows: [], total: 0 })),
      aggregateKpis: jest.fn(async () => undefined),
      findTenantTimezone: jest.fn(async () => 'Asia/Kolkata'),
    },
    writeRepo: {
      lockByIdForRecipient: jest.fn(),
      markReadIfUnread: jest.fn(async () => 1),
      markAllUnreadRead: jest.fn(async () => 3),
      softDeleteById: jest.fn(async () => 1),
      recordEventAndAudit: jest.fn(async () => undefined),
    },
  } as unknown as NotifsInboxHarnessDeps;
}

describe('ManagerNotifsInbox — Unit & Orchestrator Tests', () => {
  it('maps severity <-> priority cleanly and projects honest SYSTEM type', () => {
    expect(severityToPriority('CRITICAL')).toBe('HIGH');
    expect(severityToPriority('WARNING')).toBe('MEDIUM');
    expect(severityToPriority('INFO')).toBe('LOW');
    expect(priorityToSeverity('HIGH')).toBe('CRITICAL');
    expect(priorityToSeverity('MEDIUM')).toBe('WARNING');
    expect(priorityToSeverity('LOW')).toBe('INFO');

    const wire = toNotifInboxWire({
      id: NOTIFS_INBOX_SEED_IDS.NOTIF_ID,
      title: 'Alert',
      body: 'Body text',
      severity: 'CRITICAL',
      created_at: new Date('2026-12-26T08:00:00.000Z'),
      read_at: null,
    });
    expect(wire.type).toBe('SYSTEM');
    expect(wire.priority).toBe('HIGH');
    expect(wire.status).toBe('UNREAD');
    expect(toNotifInboxKpiWire(undefined)).toEqual({ total: 0, unread: 0, highPriority: 0, todayCount: 0 });
  });

  it('propagates DB errors as safe 500 and renders RAG markdown', async () => {
    const deps = buildDeps();
    deps.readRepo.findNotifications.mockRejectedValueOnce(new Error('PG error'));
    const { queryService } = createNotifsInboxTestHarness(deps);
    await expect(
      queryService.findNotifications(ACTOR.userId, { page: 1, limit: 50 } as NotifsInboxListQueryDto),
    ).rejects.toBeInstanceOf(NotifsInboxQueryFailedException);

    expect(
      mapNotifsInboxListToRag({
        notifications: [
          {
            id: NOTIFS_INBOX_SEED_IDS.NOTIF_ID,
            type: 'SYSTEM',
            priority: 'HIGH',
            status: 'UNREAD',
            title: 'Alert',
            message: 'Sync warning',
            memberId: null,
            memberName: null,
            createdAt: '2026-12-26T08:00:00.000Z',
            readAt: null,
          },
        ],
        total: 1,
      }),
    ).toContain('[HIGH/UNREAD] Alert');
    expect(mapNotifsInboxKpisToRag({ total: 4, unread: 2, highPriority: 1, todayCount: 1 })).toContain('Unread: 2');
  });

  it('rejects non-UUID ids with 400 and denies missing/cross-user rows with 404', async () => {
    const deps = buildDeps();
    deps.writeRepo.lockByIdForRecipient.mockResolvedValue(null);
    const { orchestrator } = createNotifsInboxTestHarness(deps);

    await expect(
      orchestrator.markRead(ACTOR, 'not-a-uuid', NOTIFS_INBOX_SEED_IDS.IDEMPOTENCY_KEY),
    ).rejects.toBeInstanceOf(NotifsInboxInvalidIdException);
    await expect(
      orchestrator.deleteNotification(ACTOR, 'bad', NOTIFS_INBOX_SEED_IDS.IDEMPOTENCY_KEY),
    ).rejects.toBeInstanceOf(NotifsInboxInvalidIdException);
    await expect(
      orchestrator.markRead(ACTOR, NOTIFS_INBOX_SEED_IDS.NOTIF_ID, NOTIFS_INBOX_SEED_IDS.IDEMPOTENCY_KEY),
    ).rejects.toBeInstanceOf(NotifsInboxNotFoundException);
    await expect(
      orchestrator.deleteNotification(ACTOR, NOTIFS_INBOX_SEED_IDS.NOTIF_ID, NOTIFS_INBOX_SEED_IDS.IDEMPOTENCY_KEY),
    ).rejects.toBeInstanceOf(NotifsInboxNotFoundException);
  });

  it('marks unread notification read, emits outbox event, soft-deletes, and invalidates cache after commit', async () => {
    const deps = buildDeps();
    deps.writeRepo.lockByIdForRecipient.mockResolvedValue({
      id: NOTIFS_INBOX_SEED_IDS.NOTIF_ID,
      branchId: NOTIFS_INBOX_SEED_IDS.BRANCH_ID,
      readAt: null,
    });
    const { orchestrator } = createNotifsInboxTestHarness(deps);

    const readRes = await orchestrator.markRead(
      ACTOR,
      NOTIFS_INBOX_SEED_IDS.NOTIF_ID,
      NOTIFS_INBOX_SEED_IDS.IDEMPOTENCY_KEY,
    );
    expect(readRes.statusCode).toBe(HttpStatus.OK);
    expect(deps.writeRepo.recordEventAndAudit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ eventName: MANAGER_NOTIFS_INBOX_EVENTS.READ }),
    );

    const allRes = await orchestrator.markAllRead(ACTOR, NOTIFS_INBOX_SEED_IDS.IDEMPOTENCY_KEY);
    expect(allRes.statusCode).toBe(HttpStatus.OK);
    expect(deps.writeRepo.markAllUnreadRead).toHaveBeenCalledTimes(1);

    const delRes = await orchestrator.deleteNotification(
      ACTOR,
      NOTIFS_INBOX_SEED_IDS.NOTIF_ID,
      NOTIFS_INBOX_SEED_IDS.IDEMPOTENCY_KEY,
    );
    expect(delRes.statusCode).toBe(HttpStatus.OK);
    expect(deps.writeRepo.softDeleteById).toHaveBeenCalledTimes(1);
    expect(deps.redisCache.set).toHaveBeenCalledTimes(3);
  });

  it('escapes ILIKE wildcards with ESCAPE clause and enforces statement_timeout/release on inbox reads', async () => {
    const query = jest.fn(async (sql: string, _params?: unknown[]) => (sql.includes('COUNT(*)') ? [{ total: 0 }] : []));
    const runner = { connect: jest.fn(async () => undefined), query, release: jest.fn(async () => undefined) };
    const repo = new ManagerNotifsInboxReadRepository({
      getCurrentTenantDataSource: jest.fn(async () => ({ createQueryRunner: () => runner })),
    } as never);

    const res = await repo.findNotifications({
      gymId: NOTIFS_INBOX_SEED_IDS.GYM_ID,
      branchId: NOTIFS_INBOX_SEED_IDS.BRANCH_ID,
      recipientUserId: NOTIFS_INBOX_SEED_IDS.ACTOR_ID,
      search: '100%_due\\now',
      page: 1,
      limit: 20,
    });
    expect(res).toEqual({ rows: [], total: 0 });
    expect(query.mock.calls[0]?.[0]).toContain('SET statement_timeout =');
    const countCall = query.mock.calls[1];
    expect(countCall?.[0]).toContain(`n."title" ILIKE $4 ESCAPE '\\'`);
    expect(countCall?.[0]).toContain(`n."body" ILIKE $4 ESCAPE '\\'`);
    expect(countCall?.[1]?.[3]).toBe('%100\\%\\_due\\\\now%');
    expect(query.mock.calls[2]?.[0]).toBe('RESET statement_timeout');
    expect(runner.release).toHaveBeenCalledTimes(1);
  });
});
