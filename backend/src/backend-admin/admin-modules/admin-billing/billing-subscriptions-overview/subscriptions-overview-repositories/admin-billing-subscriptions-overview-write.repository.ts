// RESPONSIBILITY: Transactional MASTER_DB writes for locking/toggling auto_renew, events_outbox, and audit_logs (Rules 0A.2, 8A.1, 30, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { SUB_OVERVIEW_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-constants/admin-billing-subscriptions-overview.constants';

import type {
  LockedSubscriptionRow,
  SubOverviewAuditEventInput,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-types/admin-billing-subscriptions-overview.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository executing strictly inside caller-owned MASTER_DB UnitOfWork transaction. */
@Injectable()
export class AdminBillingSubscriptionsOverviewWriteRepository {
  async lockActiveSubscription(manager: EntityManager, gymId: string): Promise<LockedSubscriptionRow | null> {
    const sql = `
      SELECT "id", "auto_renew", "status"
      FROM "platform_saas_subscriptions"
      WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL AND "status" IN ('ACTIVE', 'TRIAL', 'PAST_DUE')
      ORDER BY "expires_at" DESC, "created_at" DESC
      LIMIT 1
      FOR UPDATE
    `;
    return extractReturningRows<LockedSubscriptionRow>(await manager.query(sql, [gymId]))[0] ?? null;
  }

  async setAutoRenew(manager: EntityManager, gymId: string, subId: string, nextValue: boolean): Promise<void> {
    await manager.query(
      `UPDATE "platform_saas_subscriptions" SET "auto_renew" = $3, "updated_at" = now() WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL`,
      [gymId, subId, nextValue],
    );
  }

  async recordEventAndAudit(manager: EntityManager, input: SubOverviewAuditEventInput): Promise<void> {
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
      entityType: SUB_OVERVIEW_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>>,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
