// RESPONSIBILITY: Unit tests for domain helpers, mappers, RAG projection, query pagination, and cross-user 404 isolation (Rule 111).
// FLOW: Jest --runInBand -> domain + mapper + harness + WriteRepository SQL assertions.

import {
  isNotificationRead,
  resolveNotificationType,
  toNullableUtcDate,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-domain/superadmin-notifications.domain';
import { SuperadminNotificationNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-exceptions/superadmin-notifications.exceptions';
import { mapNotificationsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-mappers/superadmin-notifications-rag.mapper';
import {
  mapNotificationRowToWire,
  toNotificationDomainModel,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-mappers/superadmin-notifications.mapper';
import { SuperadminNotificationsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-repositories/superadmin-notifications-write.repository';
import { createNotificationsTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-tests/harness/superadmin-notifications.harness';

import type { RawPlatformNotificationRow } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-types/superadmin-notifications.types';
import type { EntityManager } from 'typeorm';

const ACTOR_ID = '44444444-4444-4444-8444-444444441701';
const SAMPLE_ROW: RawPlatformNotificationRow = {
  id: '11111111-1111-4111-8111-111111111701',
  title: 'System Load | High',
  body: 'Database CPU utilization at 90%',
  type: 'WARNING',
  read_at: null,
  created_at: '2026-09-15T08:00:00.000Z',
};

describe('communication-notifications unit verification', () => {
  it('resolves domain helpers and maps rows cleanly through NotificationDomainModel without PII', () => {
    expect(resolveNotificationType('critical')).toBe('CRITICAL');
    expect(resolveNotificationType('unknown')).toBe('INFO');
    expect(isNotificationRead(toNullableUtcDate(null))).toBe(false);
    expect(isNotificationRead(toNullableUtcDate('2026-09-15T09:00:00.000Z'))).toBe(true);

    const model = toNotificationDomainModel(SAMPLE_ROW);
    expect(model.isRead).toBe(false);
    expect(model.readAt).toBeNull();
    const wire = mapNotificationRowToWire(SAMPLE_ROW);
    expect(wire).toEqual({
      id: SAMPLE_ROW.id,
      title: 'System Load | High',
      body: 'Database CPU utilization at 90%',
      type: 'WARNING',
      read: false,
      createdAt: '2026-09-15T08:00:00.000Z',
    });
    expect(Object.keys(wire).sort()).toEqual(['body', 'createdAt', 'id', 'read', 'title', 'type']);
  });

  it('produces escaped PII-free RAG markdown for empty and populated lists', () => {
    expect(mapNotificationsToRag([])).toContain('No notifications matched');
    const md = mapNotificationsToRag([mapNotificationRowToWire(SAMPLE_ROW)]);
    expect(md).toContain('System Load \\| High');
    expect(md).toContain('| WARNING |');
    expect(md).toContain('| No |');
  });

  it('lists actor-scoped notifications with canonical PaginationMeta', async () => {
    const h = createNotificationsTestHarness();
    h.readRepo.listForUser.mockResolvedValueOnce({ rows: [SAMPLE_ROW], total: 1 });
    const res = await h.queryService.listNotifications(ACTOR_ID, {
      page: 1,
      limit: 50,
      format: 'json',
    });
    expect(h.readRepo.listForUser).toHaveBeenCalledWith(ACTOR_ID, {
      page: 1,
      limit: 50,
      format: 'json',
    });
    expect(res.data[0]?.read).toBe(false);
    expect(res.meta.total).toBe(1);
    expect(res.meta.totalPages).toBe(1);
  });

  it('enforces cross-user 404 isolation and avoids duplicate audit on already-read rows', async () => {
    const repo = new SuperadminNotificationsWriteRepository();
    const query = jest.fn();
    const manager = { query } as unknown as EntityManager;
    const meta = {
      actorId: ACTOR_ID,
      correlationId: '00000000-0000-4000-8000-000000001799',
      ipAddress: null,
    };

    query.mockResolvedValueOnce([]);
    await expect(repo.markRead(manager, SAMPLE_ROW.id, meta)).rejects.toThrow(
      SuperadminNotificationNotFoundException,
    );

    query.mockResolvedValueOnce([{ ...SAMPLE_ROW, read_at: '2026-09-15T09:00:00.000Z' }]);
    const alreadyRead = await repo.markRead(manager, SAMPLE_ROW.id, meta);
    expect(alreadyRead.read_at).toBe('2026-09-15T09:00:00.000Z');
    expect(query).toHaveBeenCalledTimes(2);
  });

  it('skips outbox/audit inserts on markAllRead when zero unread rows exist', async () => {
    const repo = new SuperadminNotificationsWriteRepository();
    const query = jest.fn();
    const manager = { query } as unknown as EntityManager;
    const meta = {
      actorId: ACTOR_ID,
      correlationId: '00000000-0000-4000-8000-000000001798',
      ipAddress: null,
    };

    query.mockResolvedValueOnce([]).mockResolvedValueOnce([SAMPLE_ROW]);
    const result = await repo.markAllRead(manager, meta);
    expect(result.updatedCount).toBe(0);
    expect(result.rows).toHaveLength(1);
    expect(query).toHaveBeenCalledTimes(2);
  });
});
