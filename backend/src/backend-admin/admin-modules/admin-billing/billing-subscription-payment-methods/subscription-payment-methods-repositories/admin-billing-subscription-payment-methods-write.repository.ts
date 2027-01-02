// RESPONSIBILITY: Transactional TENANT_DB writes for single-default switching, soft-delete, audit_logs, and events_outbox (Rules 22, 30, 35, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepository -> TENANT_DB (deterministic ORDER BY id ASC FOR UPDATE lock order).

import { Injectable } from '@nestjs/common';

import { IsNull, type EntityManager } from 'typeorm';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { PAYMENT_METHODS_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-constants/admin-billing-subscription-payment-methods.constants';
import { TenantPaymentMethodEntity } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-repositories/tenant-payment-method.entity';

import type { PaymentMethodAuditEventInput } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-types/admin-billing-subscription-payment-methods.types';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository executing strictly inside caller-owned UnitOfWork transaction. */
@Injectable()
export class AdminBillingSubscriptionPaymentMethodsWriteRepository {
  /** Inserts a tokenized payment method row inside the caller-owned UnitOfWork transaction. */
  async insertPaymentMethod(
    manager: EntityManager,
    input: {
      gymId: string;
      provider: string;
      gatewayTokenId: string;
      methodType: TenantPaymentMethodEntity['methodType'];
      brand: string | null;
      last4: string | null;
      upiIdMasked: string | null;
      bankName: string | null;
      expiryMonth: number | null;
      expiryYear: number | null;
      isDefault: boolean;
    },
  ): Promise<TenantPaymentMethodEntity> {
    const repo = manager.getRepository(TenantPaymentMethodEntity);
    return repo.save(repo.create(input));
  }

  /** Locks all active payment method rows for `gymId` in ascending ID order to eliminate deadlocks. */
  async lockAllActiveByGym(
    manager: EntityManager,
    gymId: string,
  ): Promise<TenantPaymentMethodEntity[]> {
    return manager.getRepository(TenantPaymentMethodEntity).find({
      where: { gymId, deletedAt: IsNull() },
      order: { id: 'ASC' },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Clears existing default flag(s) before promoting target (respects UQ_tenant_pm_default_active). */
  async clearDefaultFlags(manager: EntityManager, gymId: string): Promise<void> {
    await manager.query(
      `UPDATE "tenant_payment_methods"
       SET "is_default" = false, "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL AND "is_default" = true`,
      [gymId],
    );
  }

  /** Sets one active payment method as the gym default inside an active locked transaction. */
  async markAsDefault(manager: EntityManager, gymId: string, id: string): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "tenant_payment_methods"
       SET "is_default" = true, "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, id],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Soft-deletes a non-default payment method preserving audit trail. */
  async softDeleteNonDefault(manager: EntityManager, gymId: string, id: string): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "tenant_payment_methods"
       SET "is_default" = false, "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL AND "is_default" = false
       RETURNING "id"`,
      [gymId, id],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Appends immutable outbox event + PCI-redacted audit log inside the transaction. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: PaymentMethodAuditEventInput,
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
      entityType: PAYMENT_METHODS_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
