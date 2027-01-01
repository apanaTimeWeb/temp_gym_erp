// RESPONSIBILITY: Transactional MASTER_DB writes for plan upgrade requests triggered from usage analytics (Rules 0A.2, 8A.1, 30, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { USAGE_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-constants/admin-billing-usage-analytics.constants';

import type {
  UsageAuditEventInput,
  UsagePlanTier,
} from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-types/admin-billing-usage-analytics.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository executing strictly inside caller-owned MASTER_DB UnitOfWork transaction. */
@Injectable()
export class AdminBillingUsageAnalyticsWriteRepository {
  async findPublicPlanIdByTier(manager: EntityManager, tier: UsagePlanTier): Promise<string | null> {
    const sql = `
      SELECT "id"
      FROM "platform_saas_plans"
      WHERE "is_active" = true AND "is_public" = true AND "deleted_at" IS NULL
        AND (UPPER("code") LIKE $1 OR UPPER("name") LIKE $1)
      ORDER BY "price_minor" ASC, "id" ASC
      LIMIT 1
    `;
    return extractReturningRows<{ id: string }>(await manager.query(sql, [`%${tier}%`]))[0]?.id ?? null;
  }

  async findCurrentPlanIdLocked(manager: EntityManager, gymId: string): Promise<string | null> {
    await manager.query(`SELECT pg_advisory_xact_lock(hashtext('saas_upgrade:' || $1::text))`, [gymId]);
    const sql = `
      SELECT "plan_id"
      FROM "platform_saas_subscriptions"
      WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL AND "status" IN ('ACTIVE', 'TRIAL', 'PAST_DUE')
      ORDER BY "expires_at" DESC, "created_at" DESC
      LIMIT 1
      FOR UPDATE
    `;
    return extractReturningRows<{ plan_id: string }>(await manager.query(sql, [gymId]))[0]?.plan_id ?? null;
  }

  async hasPendingUpgradeRequest(manager: EntityManager, gymId: string): Promise<boolean> {
    const sql = `
      SELECT 1 AS "ok"
      FROM "platform_saas_plan_upgrade_requests"
      WHERE "gym_id" = $1::uuid AND "status" = 'PENDING'::"plat_saas_upg_status_enum" AND "deleted_at" IS NULL
      LIMIT 1
    `;
    return extractReturningRows<{ ok: number }>(await manager.query(sql, [gymId])).length > 0;
  }

  async insertUpgradeRequest(
    manager: EntityManager,
    input: { readonly id: string; readonly gymId: string; readonly currentPlanId: string | null; readonly requestedPlanId: string; readonly requestedByUserId: string; readonly note: string },
  ): Promise<void> {
    await manager.query(
      `INSERT INTO "platform_saas_plan_upgrade_requests" (
         "id", "gym_id", "current_plan_id", "requested_plan_id", "requested_by_user_id", "status", "note"
       ) VALUES (
         $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, 'PENDING'::"plat_saas_upg_status_enum", $6
       )`,
      [input.id, input.gymId, input.currentPlanId, input.requestedPlanId, input.requestedByUserId, input.note],
    );
  }

  async recordEventAndAudit(manager: EntityManager, input: UsageAuditEventInput): Promise<void> {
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
      entityType: USAGE_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
