// RESPONSIBILITY: Transactional TENANT_DB writes for member_blacklist_entries, audit_logs, and events_outbox (Rules 8A.1, 30, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (atomically syncs members.status on GLOBAL blacklist changes — BUG-0265).

import { HttpStatus, Injectable, InternalServerErrorException } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { BLACKLIST_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-constants/admin-members-blacklist-management.constants';
import {
  MemberBlacklistEntryEntity,
  type BlacklistHistoryRecord,
  type BlacklistScope,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/member-blacklist-entry.entity';

import type { BlacklistAuditEventInput } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-types/admin-members-blacklist-management.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository executing strictly inside caller-owned UnitOfWork transaction. */
@Injectable()
export class AdminMembersBlacklistManagementWriteRepository {
  /** Acquires a row-level pessimistic write lock strictly scoped to `(gymId, entryId)`. */
  async lockActiveById(
    manager: EntityManager,
    gymId: string,
    entryId: string,
  ): Promise<MemberBlacklistEntryEntity | null> {
    return manager.getRepository(MemberBlacklistEntryEntity).findOne({
      where: { id: entryId, gymId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Inserts one new blacklist entry inside the active transaction and returns its UUID. */
  async insertEntry(
    manager: EntityManager,
    values: QueryDeepPartialEntity<MemberBlacklistEntryEntity>,
  ): Promise<string> {
    const res = await manager.getRepository(MemberBlacklistEntryEntity).insert(values);
    const id = res.identifiers[0]?.id;
    if (!id) {
      throw new InternalServerErrorException({
        message: 'Blacklist entry could not be created.',
        error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
        errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    }
    return String(id);
  }

  /** Updates active/lifted status and appends immutable history atomically. */
  async updateActiveStatus(
    manager: EntityManager,
    gymId: string,
    entryId: string,
    isActive: boolean,
    liftedAt: Date | null,
    history: BlacklistHistoryRecord[],
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "member_blacklist_entries"
       SET "is_active" = $3::boolean, "lifted_at" = $4::timestamptz, "history" = $5::jsonb, "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, entryId, isActive, liftedAt, JSON.stringify(history)],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Promotes entry scope to GLOBAL with ["all"] and appends immutable history. */
  async propagateScope(
    manager: EntityManager,
    gymId: string,
    entryId: string,
    scope: BlacklistScope,
    assignedBranchIds: readonly string[],
    history: BlacklistHistoryRecord[],
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "member_blacklist_entries"
       SET "scope" = $3::"mem_blacklist_scope_enum", "assigned_branch_ids" = $4::jsonb,
           "history" = $5::jsonb, "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, entryId, scope, JSON.stringify(assignedBranchIds), JSON.stringify(history)],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Soft-deletes entry while preserving active/lifted CHECK parity and audit history. */
  async softDeleteEntry(
    manager: EntityManager,
    gymId: string,
    entryId: string,
    history: BlacklistHistoryRecord[],
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "member_blacklist_entries"
       SET "is_active" = false, "lifted_at" = COALESCE("lifted_at", now()),
           "deleted_at" = now(), "history" = $3::jsonb, "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, entryId, JSON.stringify(history)],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Syncs TENANT_DB.members.status when a GLOBAL blacklist is added/lifted/propagated (BUG-0265). */
  async syncMemberBlacklistStatus(
    manager: EntityManager,
    gymId: string,
    memberId: string,
    blacklisted: boolean,
  ): Promise<void> {
    if (blacklisted) {
      await manager.query(
        `UPDATE "members" SET "status" = 'BLACKLISTED'::"members_status_enum", "updated_at" = now()
         WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL`,
        [gymId, memberId],
      );
      return;
    }
    // Lock member row first to serialize concurrent lift/remove operations for the same member.
    await manager.query(
      `SELECT "id" FROM "members" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL FOR UPDATE`,
      [gymId, memberId],
    );
    const remaining = extractReturningRows<{ cnt: number }>(
      await manager.query(
        `SELECT COUNT(*)::int AS "cnt" FROM "member_blacklist_entries"
         WHERE "gym_id" = $1::uuid AND "member_id" = $2::uuid AND "scope" = 'GLOBAL'::"mem_blacklist_scope_enum"
           AND "is_active" = true AND "deleted_at" IS NULL`,
        [gymId, memberId],
      ),
    )[0]?.cnt ?? 0;
    if (Number(remaining) === 0) {
      await manager.query(
        `UPDATE "members" m
         SET "status" = (
           CASE
             WHEN EXISTS (
               SELECT 1 FROM "member_subscriptions" ms
               WHERE ms."gym_id" = $1::uuid AND ms."member_id" = $2::uuid AND ms."deleted_at" IS NULL
                 AND ms."status" = 'ACTIVE'::"member_subs_status_enum"
                 AND ms."end_date" >= (now() AT TIME ZONE COALESCE((
                   SELECT ts."business_timezone" FROM "tenant_settings" ts
                   WHERE ts."gym_id" = $1::uuid AND ts."deleted_at" IS NULL ORDER BY ts."updated_at" DESC LIMIT 1
                 ), 'Asia/Kolkata'))::date
             ) THEN 'ACTIVE'::"members_status_enum"
             WHEN EXISTS (
               SELECT 1 FROM "member_subscriptions" ms
               WHERE ms."gym_id" = $1::uuid AND ms."member_id" = $2::uuid AND ms."deleted_at" IS NULL
                 AND ms."status" = 'FROZEN'::"member_subs_status_enum"
             ) THEN 'FROZEN'::"members_status_enum"
             WHEN EXISTS (
               SELECT 1 FROM "member_subscriptions" ms
               WHERE ms."gym_id" = $1::uuid AND ms."member_id" = $2::uuid AND ms."deleted_at" IS NULL
                 AND (
                   ms."status" = 'EXPIRED'::"member_subs_status_enum"
                   OR (
                     ms."status" = 'ACTIVE'::"member_subs_status_enum"
                     AND ms."end_date" < (now() AT TIME ZONE COALESCE((
                       SELECT ts."business_timezone" FROM "tenant_settings" ts
                       WHERE ts."gym_id" = $1::uuid AND ts."deleted_at" IS NULL ORDER BY ts."updated_at" DESC LIMIT 1
                     ), 'Asia/Kolkata'))::date
                   )
                 )
             ) THEN 'EXPIRED'::"members_status_enum"
             ELSE 'INACTIVE'::"members_status_enum"
           END
         ), "updated_at" = now()
         WHERE m."gym_id" = $1::uuid AND m."id" = $2::uuid AND m."status" = 'BLACKLISTED'::"members_status_enum" AND m."deleted_at" IS NULL`,
        [gymId, memberId],
      );
    }
  }

  /** Appends immutable outbox event + redacted audit log record inside the transaction. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: BlacklistAuditEventInput,
  ): Promise<void> {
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
      entityType: BLACKLIST_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
