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

  /** Resolves active TENANT_DB recipient user IDs for staff/members matching audience and target branches. */
  async findTenantRecipientUserIds(
    manager: EntityManager,
    gymId: string,
    audience: readonly string[],
    targetBranchIds: readonly string[],
  ): Promise<string[]> {
    const hasAll = audience.includes('ALL');
    const includeStaff = hasAll || audience.includes('STAFF');
    const includeTrainers = hasAll || audience.includes('TRAINERS');
    const includeMembers = hasAll || audience.includes('MEMBERS');
    const ids = new Set<string>();

    if (includeStaff || includeTrainers) {
      const params: unknown[] = [gymId];
      const where = ['s."gym_id" = $1::uuid', 's."user_id" IS NOT NULL', `s."status" = 'ACTIVE'`, 's."deleted_at" IS NULL'];
      if (!includeStaff && includeTrainers) {
        where.push(`UPPER(s."role_code") LIKE '%TRAINER%'`);
      }
      if (targetBranchIds.length > 0) {
        params.push(targetBranchIds);
        where.push(`(s."primary_branch_id" = ANY($${params.length}::uuid[]) OR EXISTS (SELECT 1 FROM "branch_staff" bs WHERE bs."gym_id" = s."gym_id" AND bs."staff_id" = s."id" AND bs."branch_id" = ANY($${params.length}::uuid[]) AND bs."deleted_at" IS NULL))`);
      }
      const rows = extractReturningRows<{ user_id: string }>(
        await manager.query(`SELECT DISTINCT s."user_id" FROM "staff" s WHERE ${where.join(' AND ')}`, params),
      );
      for (const r of rows) if (r.user_id) ids.add(r.user_id);
    }

    if (includeMembers) {
      const params: unknown[] = [gymId];
      const where = ['m."gym_id" = $1::uuid', 'm."user_id" IS NOT NULL', 'm."deleted_at" IS NULL'];
      if (targetBranchIds.length > 0) {
        params.push(targetBranchIds);
        where.push(`m."branch_id" = ANY($${params.length}::uuid[])`);
      }
      const rows = extractReturningRows<{ user_id: string }>(
        await manager.query(`SELECT DISTINCT m."user_id" FROM "members" m WHERE ${where.join(' AND ')}`, params),
      );
      for (const r of rows) if (r.user_id) ids.add(r.user_id);
    }

    return [...ids];
  }

  /** Bulk-inserts fan-out notification rows into TENANT_DB.notifications for deduplicated recipients. */
  async insertNotificationsFanOut(
    manager: EntityManager,
    input: {
      gymId: string;
      branchId: string | null;
      recipientUserIds: readonly string[];
      title: string;
      body: string;
      severity: 'INFO' | 'WARNING' | 'CRITICAL';
    },
  ): Promise<number> {
    const uniqueIds = [...new Set(input.recipientUserIds.filter((uid) => typeof uid === 'string' && uid.length > 0))];
    if (uniqueIds.length === 0) return 0;
    const safeTitle = input.title.slice(0, 160);
    const safeBody = input.body.slice(0, 1000);
    const params: unknown[] = [input.gymId, input.branchId, safeTitle, safeBody, input.severity];
    const valuesSql = uniqueIds.map((uid) => {
      params.push(uid);
      return `($1::uuid, $2::uuid, $${params.length}::uuid, $3, $4, $5, NULL)`;
    });
    await manager.query(
      `INSERT INTO "notifications" ("gym_id", "branch_id", "recipient_user_id", "title", "body", "severity", "read_at")
       VALUES ${valuesSql.join(', ')}`,
      params,
    );
    return uniqueIds.length;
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
