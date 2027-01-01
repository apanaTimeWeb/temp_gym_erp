// RESPONSIBILITY: Transactional TENANT_DB writes for staff, branch_staff, audit_logs, and events_outbox (Rules 8A.1, 30, 70, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (never writes to Finance or branches tables).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { HR_STAFF_AUDIT_ENTITY_TYPE } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-constants/admin-hr-staff-management.constants';
import { StaffEntity } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/staff.entity';

import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Input required to persist immutable audit trail + outbox event atomically. */
export interface StaffAuditEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly branchId: string | null;
  readonly aggregateId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly eventPayload: Record<string, unknown>;
}

/** Intention-revealing write repository operating strictly inside caller-owned UnitOfWork TX. */
@Injectable()
export class AdminHrStaffManagementWriteRepository {
  /** Locks one active staff row FOR UPDATE scoped strictly by gymId. */
  async lockActiveById(
    manager: EntityManager,
    gymId: string,
    staffId: string,
  ): Promise<StaffEntity | null> {
    return manager.getRepository(StaffEntity).findOne({
      where: { id: staffId, gymId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Inserts one new staff row inside the active transaction and returns its generated UUID. */
  async insertStaff(
    manager: EntityManager,
    values: QueryDeepPartialEntity<StaffEntity>,
  ): Promise<string> {
    const result = await manager.getRepository(StaffEntity).insert(values);
    return String(result.identifiers[0]?.id ?? '');
  }

  /** Updates an existing tenant-scoped staff row explicitly by (id, gymId). */
  async updateStaff(
    manager: EntityManager,
    gymId: string,
    staffId: string,
    values: QueryDeepPartialEntity<StaffEntity>,
  ): Promise<void> {
    await manager.getRepository(StaffEntity).update({ id: staffId, gymId }, values);
  }

  /** Synchronizes active branch_staff junction rows atomically for multi-branch assignment. */
  async syncBranchAssignments(
    manager: EntityManager,
    gymId: string,
    staffId: string,
    primaryBranchId: string,
    branchIds: readonly string[],
  ): Promise<void> {
    const targetIds = Array.from(new Set([primaryBranchId, ...branchIds]));
    await manager.query(
      `UPDATE "branch_staff"
       SET "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid AND "deleted_at" IS NULL`,
      [gymId, staffId],
    );
    for (const branchId of targetIds) {
      await manager.query(
        `INSERT INTO "branch_staff" ("gym_id", "branch_id", "staff_id", "is_primary")
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::boolean)
         ON CONFLICT ("branch_id", "staff_id") WHERE "deleted_at" IS NULL
         DO UPDATE SET "is_primary" = EXCLUDED."is_primary", "updated_at" = now()`,
        [gymId, branchId, staffId, branchId === primaryBranchId],
      );
    }
  }

  /** Soft-deletes staff row and its branch_staff assignments atomically. */
  async softDeleteStaff(manager: EntityManager, gymId: string, staffId: string): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "staff"
       SET "status" = 'TERMINATED', "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, staffId],
    );
    await manager.query(
      `UPDATE "branch_staff"
       SET "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid AND "deleted_at" IS NULL`,
      [gymId, staffId],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Returns true when any requested staff UUID is linked to the caller's own userId. */
  async containsLinkedUser(
    manager: EntityManager,
    gymId: string,
    staffIds: readonly string[],
    userId: string,
  ): Promise<boolean> {
    const raw: unknown = await manager.query(
      `SELECT 1 AS "ok"
       FROM "staff"
       WHERE "gym_id" = $1::uuid
         AND "id" = ANY($2::uuid[])
         AND "user_id" = $3::uuid
         AND "deleted_at" IS NULL
       LIMIT 1`,
      [gymId, [...staffIds], userId],
    );
    return extractReturningRows<{ ok: number }>(raw).length > 0;
  }

  /** Bulk-deactivates matching active staff strictly within gymId; returns affected row IDs. */
  async bulkDeactivate(
    manager: EntityManager,
    gymId: string,
    staffIds: readonly string[],
  ): Promise<string[]> {
    const raw: unknown = await manager.query(
      `UPDATE "staff"
       SET "status" = 'INACTIVE', "updated_at" = now()
       WHERE "gym_id" = $1::uuid
         AND "id" = ANY($2::uuid[])
         AND "deleted_at" IS NULL
         AND "status" <> 'INACTIVE'
       RETURNING "id"`,
      [gymId, [...staffIds]],
    );
    return extractReturningRows<{ id: string }>(raw).map((row) => row.id);
  }

  /** Appends immutable outbox event + redacted audit log record inside the transaction. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: StaffAuditEventInput,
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
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: HR_STAFF_AUDIT_ENTITY_TYPE,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
