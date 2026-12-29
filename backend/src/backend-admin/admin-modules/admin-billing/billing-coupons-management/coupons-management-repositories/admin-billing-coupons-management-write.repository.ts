// RESPONSIBILITY: Transactional TENANT_DB writes for coupons, audit_logs, and events_outbox (Rules 8A.1, 30, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (never deletes immutable coupon_redemptions).

import { Injectable } from '@nestjs/common';

import { IsNull, type EntityManager } from 'typeorm';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { COUPONS_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-constants/admin-billing-coupons-management.constants';
import { CouponsNotFoundException } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-exceptions/admin-billing-coupons-management.exceptions';
import { CouponEntity } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/coupon.entity';

import type { CouponAuditEventInput } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-types/admin-billing-coupons-management.types';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository executing strictly inside caller-owned UnitOfWork transaction. */
@Injectable()
export class AdminBillingCouponsManagementWriteRepository {
  /** Locks one active coupon row FOR UPDATE scoped strictly to `(gymId, couponId)`. */
  async lockActiveById(
    manager: EntityManager,
    gymId: string,
    couponId: string,
  ): Promise<CouponEntity | null> {
    return manager.getRepository(CouponEntity).findOne({
      where: { id: couponId, gymId, deletedAt: IsNull() },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Inserts one new coupon row inside the active transaction and returns its UUID. */
  async insertCoupon(
    manager: EntityManager,
    values: QueryDeepPartialEntity<CouponEntity>,
  ): Promise<string> {
    const res = await manager.getRepository(CouponEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  /** Updates an active coupon strictly by `(id, gymId, deletedAt IS NULL)` and fails with 404 on 0 affected rows. */
  async updateCoupon(
    manager: EntityManager,
    gymId: string,
    couponId: string,
    values: QueryDeepPartialEntity<CouponEntity>,
  ): Promise<void> {
    const res = await manager
      .getRepository(CouponEntity)
      .update({ id: couponId, gymId, deletedAt: IsNull() }, values);
    if (!res.affected) throw new CouponsNotFoundException();
  }

  /** Soft-deletes a coupon while keeping immutable coupon_redemptions history intact. */
  async softDeleteCoupon(manager: EntityManager, gymId: string, couponId: string): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "coupons"
       SET "status" = 'DISABLED', "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, couponId],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Appends immutable outbox event + redacted audit log inside the transaction. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: CouponAuditEventInput,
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
      entityType: COUPONS_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
