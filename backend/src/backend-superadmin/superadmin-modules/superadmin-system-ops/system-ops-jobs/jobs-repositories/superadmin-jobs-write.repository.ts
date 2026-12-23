// RESPONSIBILITY: Transactional MASTER_DB.events_outbox write mutations and immutable PII-free audit_logs (Rules 30, 39A, 99).
// FLOW: Orchestrator -> UnitOfWork -> SuperadminJobsWriteRepository (NO self-referential outbox emission).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';

import {
  JOBS_AUDIT_ENTITY_TYPE,
  JOBS_CANCELLED_SENTINEL,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.constants';

import type { RawOutboxJobRow } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-types/superadmin-jobs.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

const JOB_RETURNING_COLUMNS = `
  "id",
  "event_name",
  "gym_id",
  "status",
  "attempts",
  "last_error",
  "payload",
  "occurred_at",
  "published_at",
  "created_at"
`;

/** Parameterized input for immutable audit_logs rows recorded alongside job mutations. */
export interface JobsAuditInput {
  readonly action: string;
  readonly entityId: string;
  readonly gymId: string | null;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
}

/** Transactional write repository strictly operating inside UnitOfWork EntityManager. */
@Injectable()
export class SuperadminJobsWriteRepository {
  /** Acquires row-level FOR UPDATE lock on a target events_outbox row before state transitions. */
  async lockById(manager: EntityManager, jobId: string): Promise<RawOutboxJobRow | null> {
    const rows = (await manager.query(
      `SELECT ${JOB_RETURNING_COLUMNS}
       FROM "events_outbox"
       WHERE "id" = $1::uuid
       FOR UPDATE`,
      [jobId],
    )) as RawOutboxJobRow[];
    return rows[0] ?? null;
  }

  /** Transitions one FAILED (or cancelled) job back to PENDING for relay retry. */
  async retryById(manager: EntityManager, jobId: string): Promise<RawOutboxJobRow | null> {
    const rows = (await manager.query(
      `WITH updated AS (
         UPDATE "events_outbox"
         SET "status" = $2::events_outbox_status_enum,
             "last_error" = NULL
         WHERE "id" = $1::uuid
           AND "status" = $3::events_outbox_status_enum
         RETURNING ${JOB_RETURNING_COLUMNS}
       )
       SELECT ${JOB_RETURNING_COLUMNS} FROM updated`,
      [jobId, OutboxEventStatus.PENDING, OutboxEventStatus.FAILED],
    )) as RawOutboxJobRow[];
    return rows[0] ?? null;
  }

  /** Retries all non-cancelled FAILED outbox rows without resurrecting explicitly cancelled jobs. */
  async retryAllFailed(manager: EntityManager): Promise<number> {
    const rows = (await manager.query(
      `WITH updated AS (
         UPDATE "events_outbox"
         SET "status" = $1::events_outbox_status_enum,
             "last_error" = NULL
         WHERE "status" = $2::events_outbox_status_enum
           AND COALESCE("last_error", '') <> $3::text
         RETURNING "id"
       )
       SELECT COUNT(*)::int AS "count" FROM updated`,
      [OutboxEventStatus.PENDING, OutboxEventStatus.FAILED, JOBS_CANCELLED_SENTINEL],
    )) as Array<{ count: number }>;
    return Number(rows[0]?.count ?? 0);
  }

  /** Retries explicitly selected FAILED (or cancelled) job UUIDs. */
  async bulkRetryFailed(manager: EntityManager, ids: readonly string[]): Promise<number> {
    const rows = (await manager.query(
      `WITH updated AS (
         UPDATE "events_outbox"
         SET "status" = $2::events_outbox_status_enum,
             "last_error" = NULL
         WHERE "id" = ANY($1::uuid[])
           AND "status" = $3::events_outbox_status_enum
         RETURNING "id"
       )
       SELECT COUNT(*)::int AS "count" FROM updated`,
      [ids, OutboxEventStatus.PENDING, OutboxEventStatus.FAILED],
    )) as Array<{ count: number }>;
    return Number(rows[0]?.count ?? 0);
  }

  /** Cancels a PENDING job by setting FAILED + JOBS_CANCELLED_SENTINEL (zero core enum DDL). */
  async cancelPendingById(manager: EntityManager, jobId: string): Promise<RawOutboxJobRow | null> {
    const rows = (await manager.query(
      `WITH updated AS (
         UPDATE "events_outbox"
         SET "status" = $2::events_outbox_status_enum,
             "last_error" = $3::text
         WHERE "id" = $1::uuid
           AND "status" = $4::events_outbox_status_enum
         RETURNING ${JOB_RETURNING_COLUMNS}
       )
       SELECT ${JOB_RETURNING_COLUMNS} FROM updated`,
      [jobId, OutboxEventStatus.FAILED, JOBS_CANCELLED_SENTINEL, OutboxEventStatus.PENDING],
    )) as RawOutboxJobRow[];
    return rows[0] ?? null;
  }

  /** Deletes one non-PENDING job row (blocks deleting live PENDING domain events). */
  async deleteNonPendingById(manager: EntityManager, jobId: string): Promise<number> {
    const rows = (await manager.query(
      `WITH deleted AS (
         DELETE FROM "events_outbox"
         WHERE "id" = $1::uuid
           AND "status" IN ($2::events_outbox_status_enum, $3::events_outbox_status_enum)
         RETURNING "id"
       )
       SELECT COUNT(*)::int AS "count" FROM deleted`,
      [jobId, OutboxEventStatus.PUBLISHED, OutboxEventStatus.FAILED],
    )) as Array<{ count: number }>;
    return Number(rows[0]?.count ?? 0);
  }

  /** Removes all completed (PUBLISHED) history rows from MASTER_DB.events_outbox. */
  async clearCompleted(manager: EntityManager): Promise<number> {
    const rows = (await manager.query(
      `WITH deleted AS (
         DELETE FROM "events_outbox"
         WHERE "status" = $1::events_outbox_status_enum
         RETURNING "id"
       )
       SELECT COUNT(*)::int AS "count" FROM deleted`,
      [OutboxEventStatus.PUBLISHED],
    )) as Array<{ count: number }>;
    return Number(rows[0]?.count ?? 0);
  }

  /** Deletes explicitly selected non-PENDING rows (never drops PENDING live events). */
  async bulkDeleteNonPending(manager: EntityManager, ids: readonly string[]): Promise<number> {
    const rows = (await manager.query(
      `WITH deleted AS (
         DELETE FROM "events_outbox"
         WHERE "id" = ANY($1::uuid[])
           AND "status" IN ($2::events_outbox_status_enum, $3::events_outbox_status_enum)
         RETURNING "id"
       )
       SELECT COUNT(*)::int AS "count" FROM deleted`,
      [ids, OutboxEventStatus.PUBLISHED, OutboxEventStatus.FAILED],
    )) as Array<{ count: number }>;
    return Number(rows[0]?.count ?? 0);
  }

  /** Appends an immutable, payload/secret-free audit entry (captures caller ip_address). */
  async recordAudit(manager: EntityManager, input: JobsAuditInput): Promise<void> {
    const auditRow: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: null,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.action,
      entityType: JOBS_AUDIT_ENTITY_TYPE,
      entityId: input.entityId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
