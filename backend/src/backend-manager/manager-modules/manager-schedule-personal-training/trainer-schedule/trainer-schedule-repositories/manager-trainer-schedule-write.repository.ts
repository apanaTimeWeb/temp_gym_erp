// RESPONSIBILITY: Transactional TENANT_DB writes for trainer_shifts, audit_logs & events_outbox (Rules 8A.1, 30, 41, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (pessimistic lock + named mutations).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { SHIFT_AUDIT_ENTITY } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-constants/manager-trainer-schedule.constants';
import { TrainerShiftEntity } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-repositories/trainer-shift.entity';

import type { ShiftAuditEventInput } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-types/manager-trainer-schedule.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository owning all direct TENANT_DB.trainer_shifts mutations strictly inside UnitOfWork TX. */
@Injectable()
export class ManagerTrainerScheduleWriteRepository {
  /** Locks an active shift strictly scoped to (gymId, branchId, id). */
  async lockActiveById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
  ): Promise<TrainerShiftEntity | null> {
    return manager.getRepository(TrainerShiftEntity).findOne({
      where: { id, gymId, branchId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Serializes concurrent overlap checks for a trainer inside the active transaction. */
  async lockTrainerStaffRow(manager: EntityManager, gymId: string, staffId: string): Promise<void> {
    await manager.query(
      `SELECT "id" FROM "staff" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid FOR UPDATE`,
      [gymId, staffId],
    );
  }

  /** Inserts a new shift row inside the active TX and returns its UUID. */
  async insertShift(
    manager: EntityManager,
    values: QueryDeepPartialEntity<TrainerShiftEntity>,
  ): Promise<string> {
    const res = await manager.getRepository(TrainerShiftEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  /** Updates mutable shift fields strictly scoped to (gymId, branchId, id). */
  async updateShiftById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
    patch: QueryDeepPartialEntity<TrainerShiftEntity>,
  ): Promise<number> {
    const res = await manager.getRepository(TrainerShiftEntity).update({ id, gymId, branchId }, patch);
    return res.affected ?? 0;
  }

  /** Soft-deletes a trainer shift strictly scoped to (gymId, branchId, id). */
  async softDeleteById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
    updatedById: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "trainer_shifts"
       SET "deleted_at" = now(), "updated_at" = now(), "updated_by_id" = $4::uuid
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, branchId, id, updatedById],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Atomically appends a durable outbox event + redacted audit_logs entry inside the active TX. */
  async recordEventAndAudit(manager: EntityManager, input: ShiftAuditEventInput): Promise<void> {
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
      entityType: SHIFT_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
