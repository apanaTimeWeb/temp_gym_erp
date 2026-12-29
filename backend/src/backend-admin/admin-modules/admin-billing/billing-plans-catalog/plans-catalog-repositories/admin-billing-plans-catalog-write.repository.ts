// RESPONSIBILITY: Transactional TENANT_DB writes for membership_plans, audit_logs, and events_outbox (Rules 8A.1, 30, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (never mutates sibling tables).

import { Injectable } from '@nestjs/common';

import { IsNull } from 'typeorm';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { PLANS_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-constants/admin-billing-plans-catalog.constants';
import { PlansNotFoundException } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-exceptions/admin-billing-plans-catalog.exceptions';
import { MembershipPlanEntity } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-repositories/membership-plan.entity';

import type { PlanAuditEventInput } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-types/admin-billing-plans-catalog.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository executing strictly inside caller-owned UnitOfWork transaction. */
@Injectable()
export class AdminBillingPlansCatalogWriteRepository {
  /** Locks one active membership plan row FOR UPDATE scoped strictly to `(gymId, planId)`. */
  async lockActiveById(
    manager: EntityManager,
    gymId: string,
    planId: string,
  ): Promise<MembershipPlanEntity | null> {
    return manager.getRepository(MembershipPlanEntity).findOne({
      where: { id: planId, gymId, deletedAt: IsNull() },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Inserts one new plan inside the active transaction and returns its UUID. */
  async insertPlan(
    manager: EntityManager,
    values: QueryDeepPartialEntity<MembershipPlanEntity>,
  ): Promise<string> {
    const res = await manager.getRepository(MembershipPlanEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  /** Updates an active plan strictly by `(id, gymId, deletedAt IS NULL)` and fails with 404 on 0 affected rows. */
  async updatePlan(
    manager: EntityManager,
    gymId: string,
    planId: string,
    values: QueryDeepPartialEntity<MembershipPlanEntity>,
  ): Promise<void> {
    const res = await manager
      .getRepository(MembershipPlanEntity)
      .update({ id: planId, gymId, deletedAt: IsNull() }, values);
    if (!res.affected) throw new PlansNotFoundException();
  }

  /** Soft-deletes a plan strictly scoped by `(id, gymId)` preserving historical subscriptions. */
  async softDeletePlan(manager: EntityManager, gymId: string, planId: string): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "membership_plans"
       SET "is_active" = false, "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, planId],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Appends immutable outbox event + redacted audit log record inside the transaction. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: PlanAuditEventInput,
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: null,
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
      branchId: null,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: PLANS_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
