// RESPONSIBILITY: Transactional TENANT_DB writes for announcements, FOR UPDATE pin toggle, events_outbox, and audit_logs (Rules 0A.2, 8A.1, 30, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { IsNull } from 'typeorm';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { ANNOUNCEMENTS_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-constants/admin-communication-notices-and-announcements.constants';
import { AnnouncementEntity } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/announcement.entity';

import type {
  AnnouncementAuditEventInput,
  AnnouncementWritePayload,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-types/admin-communication-notices-and-announcements.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository executing strictly inside caller-owned UnitOfWork transaction. */
@Injectable()
export class AdminCommNoticesWriteRepository {
  async insertAnnouncement(manager: EntityManager, input: AnnouncementWritePayload): Promise<string> {
    const id = generateUuidV4();
    await manager.getRepository(AnnouncementEntity).insert({
      id,
      gymId: input.gymId,
      branchId: input.primaryBranchId,
      title: input.title,
      body: input.body,
      priority: input.priority,
      status: input.status,
      audience: input.audience,
      targetBranchIds: input.targetBranchIds,
      publishedAt: input.publishedAt,
      expiresAt: input.expiresAt,
      isPinned: input.isPinned,
      createdByUserId: input.actorId,
      createdByName: input.actorName,
    });
    return id;
  }

  /** Locks active announcement row FOR UPDATE inside transaction before update/delete/pin toggle. */
  async lockById(
    manager: EntityManager,
    gymId: string,
    id: string,
  ): Promise<{
    id: string;
    isPinned: boolean;
    status: string;
    title: string;
    body?: string;
    priority?: string;
    audience?: string[];
    targetBranchIds?: string[];
    publishedAt?: Date | string | null;
    expiresAt?: Date | string | null;
  } | null> {
    const raw: unknown = await manager.query(
      `SELECT "id", "is_pinned" AS "isPinned", "status", "title", "body", "priority", "audience",
              "target_branch_ids" AS "targetBranchIds", "published_at" AS "publishedAt", "expires_at" AS "expiresAt"
       FROM "announcements"
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       FOR UPDATE`,
      [gymId, id],
    );
    return extractReturningRows<{
      id: string;
      isPinned: boolean;
      status: string;
      title: string;
      body?: string;
      priority?: string;
      audience?: string[];
      targetBranchIds?: string[];
      publishedAt?: Date | string | null;
      expiresAt?: Date | string | null;
    }>(raw)[0] ?? null;
  }

  async updateAnnouncement(manager: EntityManager, gymId: string, id: string, input: AnnouncementWritePayload): Promise<void> {
    await manager.getRepository(AnnouncementEntity).update(
      { id, gymId, deletedAt: IsNull() },
      {
        branchId: input.primaryBranchId,
        title: input.title,
        body: input.body,
        priority: input.priority,
        status: input.status,
        audience: input.audience,
        targetBranchIds: input.targetBranchIds,
        publishedAt: input.publishedAt,
        expiresAt: input.expiresAt,
        isPinned: input.isPinned,
      },
    );
  }

  async softDeleteAnnouncement(manager: EntityManager, gymId: string, id: string): Promise<void> {
    await manager.query(
      `UPDATE "announcements" SET "deleted_at" = now(), "updated_at" = now() WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL`,
      [gymId, id],
    );
  }

  async setPinned(manager: EntityManager, gymId: string, id: string, isPinned: boolean): Promise<void> {
    await manager.getRepository(AnnouncementEntity).update({ id, gymId, deletedAt: IsNull() }, { isPinned });
  }

  async recordEventAndAudit(manager: EntityManager, input: AnnouncementAuditEventInput): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.aggregateId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.eventPayload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);

    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: ANNOUNCEMENTS_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
