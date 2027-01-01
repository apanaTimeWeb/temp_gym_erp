// RESPONSIBILITY: Transactional TENANT_DB writes for diet_plans, audit_logs & events_outbox (Rules 8A.1, 30, 41, 50, 99).
// FLOW: OrchestratorService (UnitOfWork EntityManager) -> WriteRepository -> TENANT_DB (diet_plans, events_outbox, audit_logs).
import { Injectable } from '@nestjs/common';

import { IsNull } from 'typeorm';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { DIET_PLAN_AUDIT_ENTITY } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-constants/manager-library-diet-plans.constants';
import { DietPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/diet-plan.entity';

import type { DietPlanAuditEventInput } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-types/manager-library-diet-plans.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

@Injectable()
export class ManagerLibraryDietPlansWriteRepository {
  async lockActiveById(manager: EntityManager, gymId: string, id: string): Promise<DietPlanEntity | null> {
    return manager.getRepository(DietPlanEntity).findOne({
      where: { id, gymId, deletedAt: IsNull() },
      lock: { mode: 'pessimistic_write' },
    });
  }

  async insertDietPlan(manager: EntityManager, values: QueryDeepPartialEntity<DietPlanEntity>): Promise<string> {
    const res = await manager.getRepository(DietPlanEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  async updateDietPlanById(
    manager: EntityManager,
    gymId: string,
    id: string,
    patch: QueryDeepPartialEntity<DietPlanEntity>,
  ): Promise<number> {
    const res = await manager.getRepository(DietPlanEntity).update({ id, gymId, deletedAt: IsNull() }, patch);
    return res.affected ?? 0;
  }

  async softDeleteById(manager: EntityManager, gymId: string, id: string, updatedById: string): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "diet_plans"
       SET "deleted_at" = now(), "updated_at" = now(), "updated_by_id" = $3::uuid
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, id, updatedById],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  async recordEventAndAudit(manager: EntityManager, input: DietPlanAuditEventInput): Promise<void> {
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
      entityType: DIET_PLAN_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
