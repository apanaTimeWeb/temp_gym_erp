// RESPONSIBILITY: Unit tests for announcements query/command controllers, audience safety (MANAGERS ban), date/status derivation, idempotency replay, outbox events, and error guards.
// FLOW: Jest -> createCommNoticesHarness() (zero Selenium/E2E/HTTP API testing).

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import { ANNOUNCEMENTS_EVENTS, ANNOUNCEMENTS_LIMITS } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-constants/admin-communication-notices-and-announcements.constants';
import {
  deriveAnnouncementStatus,
  escapeLikePattern,
  normalizeAnnouncementAudience,
  normalizeTargetBranchIds,
  parseAnnouncementWindow,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-domain/admin-communication-notices-and-announcements.domain';
import { AdminAnnouncementsQueryDto } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-dto/admin-communication-notices-and-announcements-query.dto';
import {
  AnnouncementsBranchNotFoundException,
  AnnouncementsInvalidAudienceException,
  AnnouncementsInvalidDatesException,
  AnnouncementsInvalidIdException,
  AnnouncementsMutationFailedException,
  AnnouncementsNotFoundException,
  AnnouncementsUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-exceptions/admin-communication-notices-and-announcements.exceptions';
import { mapAnnouncementsToRag } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-mappers/admin-communication-notices-and-announcements-rag.mapper';
import {
  AnnouncementAudience,
  AnnouncementPriority,
  AnnouncementStatus,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/announcement.entity';
import {
  FIXTURE_ADMIN_USER_ID,
  FIXTURE_ANN_ID,
  FIXTURE_BRANCH_ID_1,
  FIXTURE_IDEMPOTENCY_KEY,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-tests/fixtures/admin-communication-notices-and-announcements-mock-scenarios';
import { createCommNoticesHarness } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-tests/harness/communication-notices-and-announcements.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: FIXTURE_ADMIN_USER_ID,
  role: UserRole.ADMIN,
  deviceSessionId: 'sess-ann-test',
  permVersion: 1,
};

const SAMPLE_ROW = {
  id: FIXTURE_ANN_ID,
  title: 'Holiday Hours',
  body: 'Open 8am-4pm.',
  priority: AnnouncementPriority.HIGH,
  status: AnnouncementStatus.ACTIVE,
  audience: ['MEMBERS'],
  target_branch_ids: [FIXTURE_BRANCH_ID_1],
  branch_names: ['Main Branch'],
  published_at: '2026-12-20T09:00:00.000Z',
  expires_at: '2026-12-30T23:59:00.000Z',
  is_pinned: true,
  view_count: 14,
  acknowledged_count: 2,
  created_by_name: 'ADMIN',
  created_at: '2026-12-19T10:00:00.000Z',
};

function makeRes(): Response {
  return { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
}

describe('AdminCommNotices Controllers & Services', () => {
  it('enforces audience safety (blocks MANAGERS), UUID branch IDs, date ordering, status derivation, and LIKE escaping', () => {
    expect(normalizeAnnouncementAudience(['members', 'TRAINERS'])).toEqual([AnnouncementAudience.MEMBERS, AnnouncementAudience.TRAINERS]);
    expect(() => normalizeAnnouncementAudience(['MANAGERS'])).toThrow(AnnouncementsInvalidAudienceException);
    expect(() => normalizeAnnouncementAudience([])).toThrow(AnnouncementsInvalidAudienceException);
    expect(normalizeTargetBranchIds([FIXTURE_BRANCH_ID_1])).toEqual([FIXTURE_BRANCH_ID_1]);
    expect(() => normalizeTargetBranchIds(['g1'])).toThrow(AnnouncementsInvalidIdException);
    expect(() => parseAnnouncementWindow('2026-12-30T00:00:00Z', '2026-12-20T00:00:00Z')).toThrow(AnnouncementsInvalidDatesException);

    const now = new Date('2026-12-24T00:00:00Z');
    expect(deriveAnnouncementStatus(new Date('2026-12-25T00:00:00Z'), new Date('2026-12-30T00:00:00Z'), false, now)).toBe(AnnouncementStatus.SCHEDULED);
    expect(deriveAnnouncementStatus(new Date('2026-12-01T00:00:00Z'), new Date('2026-12-10T00:00:00Z'), false, now)).toBe(AnnouncementStatus.EXPIRED);
    expect(deriveAnnouncementStatus(new Date('2026-12-20T00:00:00Z'), new Date('2026-12-30T00:00:00Z'), false, now)).toBe(AnnouncementStatus.ACTIVE);
    expect(deriveAnnouncementStatus(new Date('2026-12-20T00:00:00Z'), new Date('2026-12-30T00:00:00Z'), true, now)).toBe(AnnouncementStatus.DRAFT);
    expect(escapeLikePattern('100%_off\\')).toBe('100\\%\\_off\\\\');
  });

  it('rejects unauthenticated requests with 401 and returns paginated list, KPIs, and RAG projection', async () => {
    const h = await createCommNoticesHarness();
    await expect(h.queryController.fetchAnnouncements(undefined, { page: 1, limit: 10 })).rejects.toThrow(AnnouncementsUnauthenticatedException);
    await expect(h.queryController.fetchKpis(undefined)).rejects.toThrow(AnnouncementsUnauthenticatedException);

    h.readRepo.findPaginated.mockResolvedValueOnce({ rows: [SAMPLE_ROW], total: 1 });
    const list = await h.queryController.fetchAnnouncements(ACTOR, { page: 1, limit: 10 });
    expect(list.data[0]?.gymNames).toEqual(['Main Branch']);
    expect(mapAnnouncementsToRag(list.data)).toContain('PINNED');

    h.readRepo.aggregateKpis.mockResolvedValueOnce({ total: 2, active: 1, scheduled: 1, expired: 0, draft: 0, total_views: '42', pinned: 1 });
    const kpi = await h.queryController.fetchKpis(ACTOR);
    expect(kpi.data).toEqual({ total: 2, active: 1, scheduled: 1, expired: 0, draft: 0, totalViews: 42, pinned: 1 });
  });

  it('creates, toggles pin, and soft-deletes atomically emitting registered outbox events with idempotency replay and cache bump', async () => {
    const h = await createCommNoticesHarness();
    const dto = {
      title: 'Holiday Hours',
      body: 'Open 8am-4pm.',
      priority: AnnouncementPriority.HIGH,
      audience: ['MEMBERS'],
      gymIds: [FIXTURE_BRANCH_ID_1],
      publishedAt: '2026-12-20T09:00:00.000Z',
      expiresAt: '2026-12-30T23:59:00.000Z',
      isPinned: true,
    };
    h.readRepo.findActiveBranchesByIds.mockResolvedValueOnce([{ id: FIXTURE_BRANCH_ID_1, name: 'Main Branch' }]);
    h.readRepo.findById.mockResolvedValueOnce(SAMPLE_ROW);
    const res = makeRes();
    const created = await h.commandController.create(ACTOR, dto, FIXTURE_IDEMPOTENCY_KEY, undefined, res);
    expect(res.status).toHaveBeenCalledWith(HttpStatus.CREATED);
    expect(created.data.id).toBe(FIXTURE_ANN_ID);
    expect(h.writeRepo.recordEventAndAudit.mock.calls[0]?.[1]?.eventName).toBe(ANNOUNCEMENTS_EVENTS.CREATED);
    expect(h.redisCache.set).toHaveBeenCalledTimes(1);

    h.writeRepo.lockById.mockResolvedValueOnce({ id: FIXTURE_ANN_ID, isPinned: true, status: 'ACTIVE', title: 'Holiday Hours' });
    h.readRepo.findById.mockResolvedValueOnce({ ...SAMPLE_ROW, is_pinned: false });
    const pinned = await h.commandController.togglePin(ACTOR, FIXTURE_ANN_ID, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes());
    expect(pinned.data.isPinned).toBe(false);
    expect(h.writeRepo.recordEventAndAudit.mock.calls[1]?.[1]?.eventName).toBe(ANNOUNCEMENTS_EVENTS.PIN_TOGGLED);

    h.writeRepo.lockById.mockResolvedValueOnce({ id: FIXTURE_ANN_ID, isPinned: false, status: 'ACTIVE', title: 'Holiday Hours' });
    const deleted = await h.commandController.remove(ACTOR, FIXTURE_ANN_ID, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes());
    expect(deleted.data).toBeNull();
    expect(h.writeRepo.recordEventAndAudit.mock.calls[2]?.[1]?.eventName).toBe(ANNOUNCEMENTS_EVENTS.DELETED);

    h.idempotency.executeOnce.mockResolvedValueOnce({ replayed: true, statusCode: HttpStatus.OK, body: deleted });
    const replayRes = makeRes();
    await h.commandController.remove(ACTOR, FIXTURE_ANN_ID, FIXTURE_IDEMPOTENCY_KEY, undefined, replayRes);
    expect(replayRes.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, 'IDEMPOTENCY_HIT');
  });

  it('handles foreign branch 404, missing announcement 404, invalid UUID 400, and safe 500 on DB failure', async () => {
    const h = await createCommNoticesHarness();
    const dto = {
      title: 'T', body: 'B', priority: AnnouncementPriority.LOW, audience: ['ALL'],
      gymIds: [FIXTURE_BRANCH_ID_1], publishedAt: '2026-12-20T09:00:00.000Z', expiresAt: '2026-12-30T23:59:00.000Z', isPinned: false,
    };
    h.readRepo.findActiveBranchesByIds.mockResolvedValueOnce([]);
    await expect(h.commandController.create(ACTOR, dto, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(AnnouncementsBranchNotFoundException);

    h.writeRepo.lockById.mockResolvedValueOnce(null);
    await expect(h.commandController.remove(ACTOR, FIXTURE_ANN_ID, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(AnnouncementsNotFoundException);

    await expect(h.commandController.togglePin(ACTOR, 'ann1', FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(AnnouncementsInvalidIdException);

    h.writeRepo.lockById.mockRejectedValueOnce(new Error('PG secret'));
    await expect(h.commandController.remove(ACTOR, FIXTURE_ANN_ID, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(AnnouncementsMutationFailedException);
  });

  it('rejects page values exceeding MAX_PAGE to prevent unbounded OFFSET scans', async () => {
    const dto = plainToInstance(AdminAnnouncementsQueryDto, { page: ANNOUNCEMENTS_LIMITS.MAX_PAGE + 1, limit: 10 });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'page' && Boolean(e.constraints?.max))).toBe(true);
  });

  it('fans out ACTIVE announcement notifications to recipients and bumps manager inbox cache version post-commit', async () => {
    const h = await createCommNoticesHarness();
    const mgrUserId = '88888888-8888-4888-8888-888888888888';
    const now = Date.now();
    const dto = {
      title: 'Gym Closure Notice',
      body: 'Closed tomorrow for deep cleaning.',
      priority: AnnouncementPriority.HIGH,
      audience: ['ALL'],
      gymIds: [FIXTURE_BRANCH_ID_1],
      publishedAt: new Date(now - 60_000).toISOString(),
      expiresAt: new Date(now + 86_400_000).toISOString(),
      isPinned: false,
    };
    h.readRepo.findActiveBranchesByIds.mockResolvedValueOnce([{ id: FIXTURE_BRANCH_ID_1, name: 'Main Branch' }]);
    h.writeRepo.findTenantRecipientUserIds.mockResolvedValueOnce([mgrUserId, FIXTURE_ADMIN_USER_ID]);
    h.writeRepo.insertNotificationsFanOut.mockResolvedValueOnce(1);
    h.readRepo.findById.mockResolvedValueOnce({ ...SAMPLE_ROW, title: dto.title, body: dto.body, status: AnnouncementStatus.ACTIVE });

    await h.commandController.create(ACTOR, dto, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes());
    expect(h.writeRepo.insertNotificationsFanOut).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        recipientUserIds: [mgrUserId],
        severity: 'CRITICAL',
      }),
    );
    expect(h.redisCache.buildKey).toHaveBeenCalledWith(
      'manager-notifs-inbox',
      expect.stringContaining(mgrUserId),
      'inbox:ver',
    );
  });
});
