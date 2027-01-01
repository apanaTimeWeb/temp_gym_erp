// RESPONSIBILITY: Transactional TENANT_DB writes for locking/dismissing health alerts, events_outbox, and audit_logs (Rules 0A.2, 8A.1, 30, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepository -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { HEALTH_ALERTS_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-constants/admin-gyms-health-alerts-monitoring.constants';

import type {
  GymHealthAlertAuditEventInput,
  GymHealthAlertLockedRow,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-types/admin-gyms-health-alerts-monitoring.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository executing strictly inside caller-owned UnitOfWork transaction. */
@Injectable()
export class AdminGymsHealthAlertsMonitoringWriteRepository {
  async lockByIdForGym(manager: EntityManager, gymId: string, alertId: string): Promise<GymHealthAlertLockedRow | null> {
    const sql = `
      SELECT "id", "branch_id", "status", "severity", "alert_type"
      FROM "gym_health_alerts"
      WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
      FOR UPDATE
    `;
    return extractReturningRows<GymHealthAlertLockedRow>(await manager.query(sql, [gymId, alertId]))[0] ?? null;
  }

  async markResolved(manager: EntityManager, gymId: string, alertId: string, actorUserId: string): Promise<boolean> {
    const sql = `
      UPDATE "gym_health_alerts"
      SET "status" = 'RESOLVED'::"gym_health_alert_status_enum",
          "resolved_at" = now(),
          "dismissed_by_user_id" = $3::uuid,
          "updated_at" = now()
      WHERE "gym_id" = $1::uuid
        AND "id" = $2::uuid
        AND "deleted_at" IS NULL
        AND "status" <> 'RESOLVED'::"gym_health_alert_status_enum"
      RETURNING "id"
    `;
    return extractReturningRows<{ id: string }>(await manager.query(sql, [gymId, alertId, actorUserId])).length === 1;
  }

  async recordEventAndAudit(manager: EntityManager, input: GymHealthAlertAuditEventInput): Promise<void> {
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
      entityType: HEALTH_ALERTS_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>>,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
