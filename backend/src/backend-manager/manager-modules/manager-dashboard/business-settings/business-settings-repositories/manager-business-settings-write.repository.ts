// RESPONSIBILITY: Transactional TENANT_DB writes for manager-namespaced tenant_settings sections, timezone sync, outbox, and redacted audit_logs (Rules 8A.1, 30, 39A, 71, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import {
  ALL_BUSINESS_SETTINGS_SECTION_KEYS,
  BUSINESS_SETTINGS_AUDIT_ENTITY,
  BUSINESS_SETTINGS_EVENT_NAME,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';

import type {
  BusinessSettingsAuditInput,
  BusinessSettingsSectionKey,
  RawBusinessSettingRow,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-types/manager-business-settings.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository preserving deterministic lock order and zero PII in audit/outbox payloads. */
@Injectable()
export class ManagerBusinessSettingsWriteRepository {
  /** Locks requested active settings rows in sorted key order to prevent deadlocks. */
  async lockSections(
    manager: EntityManager,
    gymId: string,
    keys: readonly BusinessSettingsSectionKey[],
  ): Promise<RawBusinessSettingRow[]> {
    const sorted = [...keys].sort();
    const rows: unknown = await manager.query(
      `SELECT ts."setting_key", ts."setting_value_json", ts."business_timezone", ts."updated_at"
       FROM "tenant_settings" ts
       WHERE ts."gym_id" = $1::uuid
         AND ts."setting_key" = ANY($2::text[])
         AND ts."deleted_at" IS NULL
       ORDER BY ts."setting_key" ASC
       FOR UPDATE`,
      [gymId, sorted],
    );
    return rows as RawBusinessSettingRow[];
  }

  /** Atomically upserts one gym-scoped settings section row matching UQ_tenant_settings_key_active. */
  async upsertSection(
    manager: EntityManager,
    gymId: string,
    settingKey: BusinessSettingsSectionKey,
    jsonPayload: Record<string, unknown>,
    businessTimezone: string,
  ): Promise<void> {
    await manager.query(
      `INSERT INTO "tenant_settings" (
         "gym_id", "branch_id", "setting_key", "setting_value_json", "business_timezone"
       )
       VALUES ($1::uuid, NULL, $2::varchar, $3::jsonb, $4::varchar)
       ON CONFLICT ("gym_id", "setting_key") WHERE "deleted_at" IS NULL
       DO UPDATE SET
         "setting_value_json" = EXCLUDED."setting_value_json",
         "business_timezone" = EXCLUDED."business_timezone",
         "updated_at" = now()`,
      [gymId, settingKey, JSON.stringify(jsonPayload), businessTimezone],
    );
  }

  /** Propagates manager business_timezone strictly across manager-namespaced rows (never overwrites admin 'general'). */
  async syncBusinessTimezone(
    manager: EntityManager,
    gymId: string,
    timezone: string,
  ): Promise<void> {
    await manager.query(
      `UPDATE "tenant_settings"
       SET "business_timezone" = $2::varchar, "updated_at" = now()
       WHERE "gym_id" = $1::uuid
         AND "setting_key" = ANY($3::text[])
         AND "deleted_at" IS NULL`,
      [gymId, timezone, [...ALL_BUSINESS_SETTINGS_SECTION_KEYS]],
    );
  }

  /** Atomically appends outbox event + redacted audit_logs entry (zero raw phone/email/gstin stored). */
  async recordEventAndAudit(
    manager: EntityManager,
    input: BusinessSettingsAuditInput,
  ): Promise<void> {
    const payload = { gymId: input.gymId, updatedSections: [...input.updatedSections] };
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: BUSINESS_SETTINGS_EVENT_NAME,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.gymId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: payload as QueryDeepPartialEntity<Record<string, unknown>>,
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
      action: BUSINESS_SETTINGS_EVENT_NAME,
      entityType: BUSINESS_SETTINGS_AUDIT_ENTITY,
      entityId: input.gymId,
      oldValue: null,
      newValue: payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
