// RESPONSIBILITY: Executes atomic alert-preference updates with outbox event and redacted audit log (Rules 8A.1, 30, 99).
// FLOW: Orchestrator -> UnitOfWork -> SuperadminTeamWriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { SUPERADMIN_TEAM_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-constants/superadmin-team-management.constants';
import { SuperadminTeamAlertNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-exceptions/superadmin-team-management.exceptions';

import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Intention-revealing write repository for platform_team_alert_preferences. */
@Injectable()
export class SuperadminTeamWriteRepository {
  /** Updates enabled flags atomically, throwing 404 if any named alert rule does not exist. */
  async updateAlertPreferences(
    manager: EntityManager,
    preferences: readonly { name: string; enabled: boolean }[],
    actorId: string,
    actorRole: string,
    correlationId: string,
  ): Promise<void> {
    const now = new Date();
    for (const pref of preferences) {
      const updated = (await manager.query(
        `WITH updated AS (
           UPDATE "platform_team_alert_preferences"
           SET "enabled" = $1, "updated_at" = $2
           WHERE "name" = $3 AND "deleted_at" IS NULL
           RETURNING "id"
         )
         SELECT "id" FROM updated`,
        [pref.enabled, now, pref.name.trim()],
      )) as Array<{ id: string }>;

      if (updated.length === 0) {
        throw new SuperadminTeamAlertNotFoundException(pref.name);
      }
    }

    const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: SUPERADMIN_TEAM_EVENTS.ALERT_PREFERENCES_UPDATED,
      eventVersion: 1,
      gymId: null,
      branchId: null,
      aggregateId: generateUuidV4(),
      correlationId,
      occurredAt: now,
      payload: {
        updatedCount: preferences.length,
        names: preferences.map((p) => p.name.trim()),
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxPayload);

    const auditPayload: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: null,
      branchId: null,
      actorId,
      actorRole,
      action: SUPERADMIN_TEAM_EVENTS.ALERT_PREFERENCES_UPDATED,
      entityType: 'platform_team_alert_preferences',
      entityId: 'batch',
      oldValue: null,
      newValue: {
        preferences: preferences.map((p) => ({ name: p.name.trim(), enabled: p.enabled })),
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);
  }
}
