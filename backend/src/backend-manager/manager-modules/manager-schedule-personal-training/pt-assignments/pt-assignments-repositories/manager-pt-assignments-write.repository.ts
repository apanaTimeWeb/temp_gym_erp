// RESPONSIBILITY: Transactional TENANT_DB writes for pt_assignments, audit_logs & events_outbox (Rules 8A.1, 30, 41, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (pessimistic write lock + atomic session decrement).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { PT_ASSIGNMENT_AUDIT_ENTITY } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-constants/manager-pt-assignments.constants';
import {
  PtAssignmentEntity,
  PtAssignmentStatus,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/pt-assignment.entity';

import type { PtAuditEventInput } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-types/manager-pt-assignments.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository owning all direct TENANT_DB.pt_assignments mutations strictly inside UnitOfWork TX. */
@Injectable()
export class ManagerPtAssignmentsWriteRepository {
  /** Acquires a pessimistic write lock on an active PT assignment scoped to (gymId, branchId, id). */
  async lockActiveById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
  ): Promise<PtAssignmentEntity | null> {
    return manager.getRepository(PtAssignmentEntity).findOne({
      where: { id, gymId, branchId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Inserts a new PT assignment row inside the active TX and returns its UUID. */
  async insertAssignment(
    manager: EntityManager,
    values: QueryDeepPartialEntity<PtAssignmentEntity>,
  ): Promise<string> {
    const res = await manager.getRepository(PtAssignmentEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  /** Atomically consumes 1 session and marks COMPLETED when remaining_sessions hits 0. */
  async completeOneSessionConditionally(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
    updatedById: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "pt_assignments"
       SET "completed_sessions" = "completed_sessions" + 1,
           "remaining_sessions" = "remaining_sessions" - 1,
           "status" = CASE
             WHEN "remaining_sessions" - 1 = 0 THEN 'COMPLETED'::pt_assignments_status_enum
             ELSE "status"
           END,
           "updated_by_id" = $4::uuid,
           "updated_at" = now()
       WHERE "gym_id" = $1::uuid
         AND "branch_id" = $2::uuid
         AND "id" = $3::uuid
         AND "status" = $5::pt_assignments_status_enum
         AND "remaining_sessions" > 0
         AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, branchId, id, updatedById, PtAssignmentStatus.ACTIVE],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Atomically appends a durable outbox event + redacted audit_logs entry inside the active TX (Rules 8A.1, 30). */
  async recordEventAndAudit(manager: EntityManager, input: PtAuditEventInput): Promise<void> {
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
      entityType: PT_ASSIGNMENT_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
