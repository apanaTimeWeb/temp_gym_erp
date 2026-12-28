// RESPONSIBILITY: Transactional TENANT_DB writes for workout_plans, audit_logs & events_outbox (Rules 8A.1, 30, 41, 50, 99).
// FLOW: OrchestratorService (UnitOfWork EntityManager) -> WriteRepository -> TENANT_DB (workout_plans, events_outbox, audit_logs).
import { Injectable } from '@nestjs/common';

import { IsNull } from 'typeorm';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { WORKOUT_PLAN_AUDIT_ENTITY } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-constants/manager-workout-plan-management.constants';
import { WorkoutPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/workout-plan.entity';

import type { WorkoutPlanAuditEventInput } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-types/manager-workout-plan-management.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

@Injectable()
export class ManagerWorkoutPlanManagementWriteRepository {
  async lockActiveById(manager: EntityManager, gymId: string, id: string): Promise<WorkoutPlanEntity | null> {
    return manager.getRepository(WorkoutPlanEntity).findOne({
      where: { id, gymId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  async insertPlan(manager: EntityManager, values: QueryDeepPartialEntity<WorkoutPlanEntity>): Promise<string> {
    const res = await manager.getRepository(WorkoutPlanEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  async updatePlanById(
    manager: EntityManager,
    gymId: string,
    id: string,
    patch: QueryDeepPartialEntity<WorkoutPlanEntity>,
  ): Promise<number> {
    const res = await manager.getRepository(WorkoutPlanEntity).update({ id, gymId, deletedAt: IsNull() }, patch);
    return res.affected ?? 0;
  }

  async softDeleteById(manager: EntityManager, gymId: string, id: string, updatedById: string): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "workout_plans"
       SET "deleted_at" = now(), "updated_at" = now(), "updated_by_id" = $3::uuid
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, id, updatedById],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  async recordEventAndAudit(manager: EntityManager, input: WorkoutPlanAuditEventInput): Promise<void> {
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
      entityType: WORKOUT_PLAN_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
