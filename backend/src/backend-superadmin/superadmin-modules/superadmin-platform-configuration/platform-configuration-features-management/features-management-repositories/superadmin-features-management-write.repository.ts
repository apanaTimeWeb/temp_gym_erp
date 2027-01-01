// RESPONSIBILITY: Atomic MASTER_DB writes for platform_feature_flags, canary overrides, outbox, and audit_logs (Rules 8A.1, 29, 30, 99).
// FLOW: Orchestrator -> UnitOfWork -> SuperadminFeaturesManagementWriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { FEATURE_FLAG_AUDIT_ENTITY_TYPE } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-constants/superadmin-features-management.constants';
import { PlatformFeatureFlagEntity } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-repositories/platform-feature-flag.entity';

import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface LockedGlobalFlagRow {
  readonly id: string;
  readonly flag_key: string;
  readonly is_enabled: boolean;
  readonly description: string | null;
  readonly config_json: Record<string, unknown> | null;
}

interface AuditAndEventInput {
  readonly eventName: string;
  readonly flagId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly payload: Record<string, unknown>;
}

/** Intention-revealing write repository strictly owning platform_feature_flags mutations (Rule 99). */
@Injectable()
export class SuperadminFeaturesManagementWriteRepository {
  /** Inserts a new global feature flag row (gym_id IS NULL) and returns its generated UUID. */
  async createGlobalFlag(
    manager: EntityManager,
    input: {
      flagKey: string;
      name: string;
      description: string | null;
      isEnabled: boolean;
    },
  ): Promise<string> {
    const repo = manager.getRepository(PlatformFeatureFlagEntity);
    const saved = await repo.save(
      repo.create({
        flagKey: input.flagKey,
        gymId: null,
        isEnabled: input.isEnabled,
        description: input.description,
        configJson: { name: input.name },
      }),
    );
    return saved.id;
  }

  /** Locks one active global feature flag row inside an active transaction to prevent race drift. */
  async lockGlobalFlagById(
    manager: EntityManager,
    flagId: string,
  ): Promise<LockedGlobalFlagRow | null> {
    const raw: unknown = await manager.query(
      `SELECT "id", "flag_key", "is_enabled", "description", "config_json"
       FROM "platform_feature_flags"
       WHERE "id" = $1::uuid AND "gym_id" IS NULL AND "deleted_at" IS NULL
       FOR UPDATE`,
      [flagId],
    );
    return extractReturningRows<LockedGlobalFlagRow>(raw)[0] ?? null;
  }

  /** Updates mutable metadata or global toggle state on one global flag row. */
  async updateGlobalFlag(
    manager: EntityManager,
    flagId: string,
    patch: {
      isEnabled?: boolean;
      description?: string | null;
      configJson?: Record<string, unknown>;
    },
  ): Promise<void> {
    const payload: QueryDeepPartialEntity<PlatformFeatureFlagEntity> = {};
    if (patch.isEnabled !== undefined) payload.isEnabled = patch.isEnabled;
    if (patch.description !== undefined) payload.description = patch.description;
    if (patch.configJson !== undefined) {
      payload.configJson = patch.configJson as QueryDeepPartialEntity<Record<string, unknown>>;
    }
    if (Object.keys(payload).length > 0) {
      await manager.getRepository(PlatformFeatureFlagEntity).update({ id: flagId }, payload);
    }
  }

  /** Synchronizes per-gym canary override rows using real FK-protected rows & UQ_plat_ff_key_gym_id. */
  async syncTenantOverrides(
    manager: EntityManager,
    flagKey: string,
    desiredTenantIds: readonly string[],
  ): Promise<void> {
    if (desiredTenantIds.length === 0) {
      await manager.query(
        `UPDATE "platform_feature_flags"
         SET "deleted_at" = NOW(), "updated_at" = NOW()
         WHERE "flag_key" = $1::varchar AND "gym_id" IS NOT NULL AND "deleted_at" IS NULL`,
        [flagKey],
      );
      return;
    }
    await manager.query(
      `UPDATE "platform_feature_flags"
       SET "deleted_at" = NOW(), "updated_at" = NOW()
       WHERE "flag_key" = $1::varchar
         AND "gym_id" IS NOT NULL
         AND "deleted_at" IS NULL
         AND NOT ("gym_id" = ANY($2::uuid[]))`,
      [flagKey, desiredTenantIds],
    );
    await manager.query(
      `INSERT INTO "platform_feature_flags" ("flag_key", "gym_id", "is_enabled", "config_json")
       SELECT $1::varchar, tid, true, '{}'::jsonb
       FROM UNNEST($2::uuid[]) AS tid
       ON CONFLICT ("flag_key", "gym_id") WHERE "gym_id" IS NOT NULL AND "deleted_at" IS NULL
       DO UPDATE SET "is_enabled" = true, "updated_at" = NOW()`,
      [flagKey, desiredTenantIds],
    );
  }

  /** Soft-deletes a global flag and every active per-gym canary override sharing its flag_key. */
  async softDeleteFlagAndOverrides(
    manager: EntityManager,
    flagId: string,
    flagKey: string,
  ): Promise<void> {
    await manager.query(
      `UPDATE "platform_feature_flags"
       SET "deleted_at" = NOW(), "updated_at" = NOW()
       WHERE ("id" = $1::uuid OR "flag_key" = $2::varchar) AND "deleted_at" IS NULL`,
      [flagId, flagKey],
    );
  }

  /** Writes transactional outbox event and redacted immutable audit log atomically (Rules 8A.1 & 30). */
  async recordEventAndAudit(manager: EntityManager, input: AuditAndEventInput): Promise<void> {
    const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: null,
      branchId: null,
      aggregateId: input.flagId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxPayload);

    const auditPayload: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: null,
      branchId: null,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: FEATURE_FLAG_AUDIT_ENTITY_TYPE,
      entityId: input.flagId,
      oldValue: null,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);
  }
}
