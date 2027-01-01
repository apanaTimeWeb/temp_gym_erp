// RESPONSIBILITY: Transactional TENANT_DB writes for tenant_settings, redacted audit_logs, and events_outbox (Rules 8A.1, 30, 70, 99).
// FLOW: Orchestrator -> UnitOfWork -> AdminSettingsManagementWriteRepository -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import {
  SETTINGS_AUDIT_ENTITY_TYPE,
  SETTINGS_MANAGEMENT_EVENTS,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-constants/admin-settings-management.constants';

import type { SettingsSectionKey } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-constants/admin-settings-management.constants';
import type { RawTenantSettingRow } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-types/admin-settings-management.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Input required to record atomic outbox event + redacted audit log entry. */
export interface SettingsAuditEventInput {
  readonly gymId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly updatedSections: readonly SettingsSectionKey[];
  readonly oldSnapshot: Record<string, unknown>;
  readonly newSnapshot: Record<string, unknown>;
}

/** Intention-revealing write repository operating strictly inside caller-owned UnitOfWork transactions. */
@Injectable()
export class AdminSettingsManagementWriteRepository {
  /** Locks requested active settings rows in sorted key order to eliminate concurrent deadlocks. */
  async lockActiveSections(
    manager: EntityManager,
    gymId: string,
    sectionKeys: readonly SettingsSectionKey[],
  ): Promise<RawTenantSettingRow[]> {
    const sorted = [...sectionKeys].sort();
    const raw: unknown = await manager.query(
      `SELECT
         "id",
         "gym_id",
         "branch_id",
         "setting_key",
         "setting_value_json",
         "business_timezone",
         "created_at",
         "updated_at"
       FROM "tenant_settings"
       WHERE "gym_id" = $1::uuid
         AND "setting_key" = ANY($2::text[])
         AND "deleted_at" IS NULL
       ORDER BY "setting_key" ASC
       FOR UPDATE`,
      [gymId, sorted],
    );
    return extractReturningRows<RawTenantSettingRow>(raw);
  }

  /** Atomically upserts one gym-scoped settings section row matching partial unique index. */
  async upsertSection(
    manager: EntityManager,
    gymId: string,
    sectionKey: SettingsSectionKey,
    nextJson: Record<string, unknown>,
    businessTimezone: string,
  ): Promise<void> {
    await manager.query(
      `INSERT INTO "tenant_settings" (
         "gym_id",
         "branch_id",
         "setting_key",
         "setting_value_json",
         "business_timezone"
       )
       VALUES ($1::uuid, NULL, $2::varchar, $3::jsonb, $4::varchar)
       ON CONFLICT ("gym_id", "setting_key") WHERE "deleted_at" IS NULL
       DO UPDATE SET
         "setting_value_json" = EXCLUDED."setting_value_json",
         "business_timezone" = EXCLUDED."business_timezone",
         "updated_at" = now()`,
      [gymId, sectionKey, JSON.stringify(nextJson), businessTimezone],
    );
  }

  /** Propagates authoritative business_timezone across all active settings rows for the gym (Rule 71). */
  async syncBusinessTimezone(
    manager: EntityManager,
    gymId: string,
    timezone: string,
  ): Promise<void> {
    await manager.query(
      `UPDATE "tenant_settings"
       SET "business_timezone" = $2::varchar,
           "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL`,
      [gymId, timezone],
    );
  }

  /** Persists outbox event + redacted immutable audit log row atomically inside the transaction. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: SettingsAuditEventInput,
  ): Promise<void> {
    const outboxPayload = {
      gymId: input.gymId,
      updatedSections: [...input.updatedSections],
    };
    const outboxRow: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: SETTINGS_MANAGEMENT_EVENTS.TENANT_UPDATED,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: null,
      aggregateId: input.gymId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: outboxPayload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxRow);

    const auditRow: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: null,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: SETTINGS_MANAGEMENT_EVENTS.TENANT_UPDATED,
      entityType: SETTINGS_AUDIT_ENTITY_TYPE,
      entityId: input.gymId,
      oldValue: input.oldSnapshot as QueryDeepPartialEntity<Record<string, unknown>>,
      newValue: input.newSnapshot as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
