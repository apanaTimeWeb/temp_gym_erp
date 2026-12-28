// RESPONSIBILITY: Atomic TENANT_DB writes for notification read-state, transactional outbox, and redacted audit logs (Rules 8A.1, 30, 39A, 99, 111).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> notifications + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TRAINER_NOTIFICATIONS_DEFAULTS } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-constants/trainer-account-notifications.constants';

import type {
  RawTrainerNotificationRow,
  TrainerNotificationAuditEventInput,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-types/trainer-account-notifications.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

const SQL_LOCK_BY_ID = `SELECT "id", "title", "body", "severity", "created_at", "read_at"
FROM "notifications"
WHERE "gym_id" = $1::uuid
  AND ($2::uuid IS NULL OR "branch_id" = $2::uuid OR "branch_id" IS NULL)
  AND "recipient_user_id" = $3::uuid
  AND "id" = $4::uuid
  AND "deleted_at" IS NULL
FOR UPDATE`;

const SQL_MARK_READ_RETURNING = `UPDATE "notifications"
SET "read_at" = COALESCE("read_at", now()), "updated_at" = now()
WHERE "gym_id" = $1::uuid
  AND ($2::uuid IS NULL OR "branch_id" = $2::uuid OR "branch_id" IS NULL)
  AND "recipient_user_id" = $3::uuid
  AND "id" = $4::uuid
  AND "deleted_at" IS NULL
RETURNING "id", "title", "body", "severity", "created_at", "read_at"`;

const SQL_MARK_ALL_READ = `UPDATE "notifications"
SET "read_at" = now(), "updated_at" = now()
WHERE "gym_id" = $1::uuid
  AND ($2::uuid IS NULL OR "branch_id" = $2::uuid OR "branch_id" IS NULL)
  AND "recipient_user_id" = $3::uuid
  AND "read_at" IS NULL
  AND "deleted_at" IS NULL
RETURNING "id"`;

/** Write repository enforcing recipient/tenant isolation and Rule 111 soft-delete checks. */
@Injectable()
export class TrainerAccountNotificationsWriteRepository {
  /** Locks a single active notification owned strictly by caller FOR UPDATE. */
  async lockByIdForRecipient(
    manager: EntityManager,
    gymId: string,
    branchId: string | null,
    recipientUserId: string,
    id: string,
  ): Promise<RawTrainerNotificationRow | null> {
    const raw: unknown = await manager.query(SQL_LOCK_BY_ID, [gymId, branchId, recipientUserId, id]);
    return extractReturningRows<RawTrainerNotificationRow>(raw)[0] ?? null;
  }

  /** Marks a notification read without overwriting an existing read_at timestamp; returns updated row. */
  async markReadIfUnread(
    manager: EntityManager,
    gymId: string,
    branchId: string | null,
    recipientUserId: string,
    id: string,
  ): Promise<RawTrainerNotificationRow | null> {
    const raw: unknown = await manager.query(SQL_MARK_READ_RETURNING, [
      gymId,
      branchId,
      recipientUserId,
      id,
    ]);
    return extractReturningRows<RawTrainerNotificationRow>(raw)[0] ?? null;
  }

  /** Marks all unread notifications owned strictly by caller read; returns affected row count. */
  async markAllUnreadRead(
    manager: EntityManager,
    gymId: string,
    branchId: string | null,
    recipientUserId: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(SQL_MARK_ALL_READ, [
      gymId,
      branchId,
      recipientUserId,
    ]);
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Inserts canonical 8-field outbox event and redacted immutable audit log inside active TX. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: TrainerNotificationAuditEventInput,
  ): Promise<void> {
    const outboxRow: QueryDeepPartialEntity<EventsOutboxEntity> = {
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
    await manager.getRepository(EventsOutboxEntity).insert(outboxRow);

    const auditRow: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: UserRole.TRAINER,
      action: input.eventName,
      entityType: TRAINER_NOTIFICATIONS_DEFAULTS.AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
