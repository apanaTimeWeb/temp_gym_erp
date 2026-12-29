// RESPONSIBILITY: Unit tests for notifications controllers, per-recipient isolation, read/read-all idempotency, outbox events, RAG output, and safe errors.
// FLOW: Jest -> createCommNotifsHarness() (zero Selenium/E2E/HTTP API testing).

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import {
  NOTIFICATIONS_EVENTS,
  NOTIFICATIONS_LIMITS,
} from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-constants/admin-communication-notifications-center.constants';
import { AdminNotificationsQueryDto } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-dto/admin-communication-notifications-center-query.dto';
import {
  NotificationsInvalidIdException,
  NotificationsMutationFailedException,
  NotificationsNotFoundException,
  NotificationsQueryFailedException,
  NotificationsUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-exceptions/admin-communication-notifications-center.exceptions';
import { mapNotificationsToRag } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-mappers/admin-communication-notifications-center-rag.mapper';
import { NotificationSeverity } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-repositories/notification.entity';
import {
  FIXTURE_ADMIN_USER_ID,
  FIXTURE_BRANCH_ID,
  FIXTURE_IDEMPOTENCY_KEY,
  FIXTURE_NOTIF_ID,
} from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-tests/fixtures/admin-communication-notifications-center-mock-scenarios';
import { createCommNotifsHarness } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-tests/harness/communication-notifications-center.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: FIXTURE_ADMIN_USER_ID,
  role: UserRole.ADMIN,
  deviceSessionId: 'sess-notif-test',
  permVersion: 1,
};

const SAMPLE_ROW = {
  id: FIXTURE_NOTIF_ID,
  title: 'Payment received',
  body: 'Invoice INV-101 paid.',
  severity: NotificationSeverity.INFO,
  read_at: null,
  created_at: '2026-12-20T12:00:00.000Z',
  branch_id: FIXTURE_BRANCH_ID,
  branch_name: 'Main Branch',
};

function makeRes(): Response {
  return { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
}

describe('AdminCommNotifs Controllers & Services', () => {
  it('rejects unauthenticated requests with 401 and returns scoped notifications with RAG projection', async () => {
    const h = await createCommNotifsHarness();
    await expect(h.queryController.fetchNotifications(undefined, { page: 1, limit: 50 })).rejects.toThrow(NotificationsUnauthenticatedException);
    await expect(h.commandController.markAllRead(undefined, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(NotificationsUnauthenticatedException);
    await expect(h.commandController.markRead(undefined, FIXTURE_NOTIF_ID, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(NotificationsUnauthenticatedException);

    h.readRepo.findPaginated.mockResolvedValueOnce({ rows: [SAMPLE_ROW], total: 1 });
    const list = await h.queryController.fetchNotifications(ACTOR, { read: false, page: 1, limit: 50 });
    expect(list.data[0]?.read).toBe(false);
    expect(list.data[0]?.branchName).toBe('Main Branch');
    expect(h.readRepo.findPaginated.mock.calls[0]?.[0]?.recipientUserId).toBe(FIXTURE_ADMIN_USER_ID);
    expect(mapNotificationsToRag(list.data)).toContain('UNREAD');
    expect(mapNotificationsToRag([])).toContain('No notifications');
  });

  it('marks single notification read and markAllRead atomically emitting registered events with cache bump and replay header', async () => {
    const h = await createCommNotifsHarness();
    h.writeRepo.lockByIdForRecipient.mockResolvedValueOnce({ id: FIXTURE_NOTIF_ID, branchId: FIXTURE_BRANCH_ID, readAt: null });
    h.readRepo.findByIdForRecipient.mockResolvedValueOnce({ ...SAMPLE_ROW, read_at: '2026-12-24T09:00:00.000Z' });
    const single = await h.commandController.markRead(ACTOR, FIXTURE_NOTIF_ID, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes());
    expect(single.data.read).toBe(true);
    expect(h.writeRepo.recordEventAndAudit.mock.calls[0]?.[1]?.eventName).toBe(NOTIFICATIONS_EVENTS.READ);
    expect(h.redisCache.set).toHaveBeenCalledTimes(1);

    h.writeRepo.markAllUnreadRead.mockResolvedValueOnce(3);
    const allRes = makeRes();
    const all = await h.commandController.markAllRead(ACTOR, FIXTURE_IDEMPOTENCY_KEY, undefined, allRes);
    expect(all.data).toBeNull();
    expect(h.writeRepo.recordEventAndAudit.mock.calls[1]?.[1]?.eventName).toBe(NOTIFICATIONS_EVENTS.READ_ALL);
    expect(h.redisCache.set).toHaveBeenCalledTimes(2);

    h.idempotency.executeOnce.mockResolvedValueOnce({ replayed: true, statusCode: HttpStatus.OK, body: all });
    const replayRes = makeRes();
    await h.commandController.markAllRead(ACTOR, FIXTURE_IDEMPOTENCY_KEY, undefined, replayRes);
    expect(replayRes.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, 'IDEMPOTENCY_HIT');
  });

  it('handles invalid UUID 400, missing/foreign user notification 404, and safe 500 on DB failures', async () => {
    const h = await createCommNotifsHarness();
    await expect(h.queryController.fetchNotifications(ACTOR, { branchId: 'g1', page: 1, limit: 10 })).rejects.toThrow(NotificationsInvalidIdException);
    await expect(h.commandController.markRead(ACTOR, 'n1', FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(NotificationsInvalidIdException);

    h.writeRepo.lockByIdForRecipient.mockResolvedValueOnce(null);
    await expect(h.commandController.markRead(ACTOR, FIXTURE_NOTIF_ID, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(NotificationsNotFoundException);

    h.readRepo.findPaginated.mockRejectedValueOnce(new Error('PG secret'));
    await expect(h.queryController.fetchNotifications(ACTOR, { page: 1, limit: 10 })).rejects.toThrow(NotificationsQueryFailedException);

    h.writeRepo.markAllUnreadRead.mockRejectedValueOnce(new Error('PG secret'));
    await expect(h.commandController.markAllRead(ACTOR, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(NotificationsMutationFailedException);
  });

  it('rejects page values exceeding MAX_PAGE to prevent unbounded OFFSET scans', async () => {
    const dto = plainToInstance(AdminNotificationsQueryDto, { page: NOTIFICATIONS_LIMITS.MAX_PAGE + 1, limit: 10 });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'page' && Boolean(e.constraints?.max))).toBe(true);
  });
});
