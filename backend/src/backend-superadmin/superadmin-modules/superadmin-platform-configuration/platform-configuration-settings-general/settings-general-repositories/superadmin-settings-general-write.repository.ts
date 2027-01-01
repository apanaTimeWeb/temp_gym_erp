// RESPONSIBILITY: Transactional MASTER_DB writes for platform_settings, outbox events, and audit_logs (Rules 8A.1, 30, 53, 99).
// FLOW: Orchestrator -> UnitOfWork -> SuperadminSettingsGeneralWriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { PLATFORM_SETTING_AUDIT_ENTITY_TYPE } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-constants/superadmin-settings-general.constants';

import type { RawPlatformSettingRow } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-types/superadmin-settings-general.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface AuditAndEventInput {
  readonly eventName: string;
  readonly settingId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly payload: Record<string, unknown>;
}

/** Intention-revealing write repository locking rows with FOR UPDATE before mutating. */
@Injectable()
export class SuperadminSettingsGeneralWriteRepository {
  /** Locks one active platform setting row under FOR UPDATE inside UnitOfWork. */
  async lockActiveById(
    manager: EntityManager,
    settingId: string,
  ): Promise<RawPlatformSettingRow | null> {
    const raw: unknown = await manager.query(
      `SELECT
         "id",
         "setting_key",
         "setting_value_json",
         "description",
         "category",
         "data_type",
         "is_sensitive",
         "value_encrypted",
         "created_at",
         "updated_at"
       FROM "platform_settings"
       WHERE "id" = $1::uuid AND "deleted_at" IS NULL
       FOR UPDATE`,
      [settingId],
    );
    return extractReturningRows<RawPlatformSettingRow>(raw)[0] ?? null;
  }

  /** Persists a non-sensitive JSONB setting update atomically (clears any stale ciphertext). */
  async updateNonSensitiveSetting(
    manager: EntityManager,
    settingId: string,
    nextJson: Record<string, unknown>,
  ): Promise<void> {
    await manager.query(
      `UPDATE "platform_settings"
       SET "setting_value_json" = $2::jsonb,
           "value_encrypted" = NULL,
           "updated_at" = now()
       WHERE "id" = $1::uuid AND "deleted_at" IS NULL`,
      [settingId, JSON.stringify(nextJson)],
    );
  }

  /** Persists encrypted secret ciphertext ONLY inside value_encrypted and wipes setting_value_json. */
  async updateSensitiveSetting(
    manager: EntityManager,
    settingId: string,
    encryptedCiphertext: string,
  ): Promise<void> {
    await manager.query(
      `UPDATE "platform_settings"
       SET "setting_value_json" = '{}'::jsonb,
           "is_sensitive" = true,
           "value_encrypted" = $2::text,
           "updated_at" = now()
       WHERE "id" = $1::uuid AND "deleted_at" IS NULL`,
      [settingId, encryptedCiphertext],
    );
  }

  /** Records outbox event and secret-free immutable audit log row atomically (gym_id = NULL). */
  async recordEventAndAudit(manager: EntityManager, input: AuditAndEventInput): Promise<void> {
    const outboxRow: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: null,
      branchId: null,
      aggregateId: input.settingId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxRow);

    const auditRow: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: null,
      branchId: null,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: PLATFORM_SETTING_AUDIT_ENTITY_TYPE,
      entityId: input.settingId,
      oldValue: null,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
