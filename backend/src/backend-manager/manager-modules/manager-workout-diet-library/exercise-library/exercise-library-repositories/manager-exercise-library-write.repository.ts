// RESPONSIBILITY: Transactional TENANT_DB writes for exercises, audit_logs & events_outbox (Rules 8A.1, 30, 41, 50, 99).
import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { EXERCISE_AUDIT_ENTITY } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-constants/manager-exercise-library.constants';
import { ExerciseEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/exercise.entity';

import type { ExerciseAuditEventInput } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-types/manager-exercise-library.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

@Injectable()
export class ManagerExerciseLibraryWriteRepository {
  async lockActiveById(manager: EntityManager, gymId: string, id: string): Promise<ExerciseEntity | null> {
    return manager.getRepository(ExerciseEntity).findOne({
      where: { id, gymId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  async insertExercise(manager: EntityManager, values: QueryDeepPartialEntity<ExerciseEntity>): Promise<string> {
    const res = await manager.getRepository(ExerciseEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  async updateExerciseById(
    manager: EntityManager,
    gymId: string,
    id: string,
    patch: QueryDeepPartialEntity<ExerciseEntity>,
  ): Promise<number> {
    const res = await manager.getRepository(ExerciseEntity).update({ id, gymId }, patch);
    return res.affected ?? 0;
  }

  async softDeleteById(manager: EntityManager, gymId: string, id: string, updatedById: string): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "exercises"
       SET "deleted_at" = now(), "updated_at" = now(), "updated_by_id" = $3::uuid
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, id, updatedById],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  async recordEventAndAudit(manager: EntityManager, input: ExerciseAuditEventInput): Promise<void> {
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
      entityType: EXERCISE_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
