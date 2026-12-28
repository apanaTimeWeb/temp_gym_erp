// RESPONSIBILITY: Atomic MASTER_DB writes for developer_api anchor, hashed API keys, outbox, and audit_logs (Rules 8A.1, 30, 52, 99).
// FLOW: Orchestrator -> UnitOfWork -> SuperadminIntegrationsManagementWriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import {
  DEVELOPER_API_PROVIDER_KEY,
  INTEGRATIONS_MANAGEMENT_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-constants/superadmin-integrations-management.constants';
import { SuperadminIntegrationAnchorUnavailableException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-exceptions/superadmin-integrations-management.exceptions';
import { PlatformIntegrationApiKeyEntity } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-repositories/platform-integration-api-key.entity';

import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface InsertApiKeyInput {
  readonly integrationId: string;
  readonly gymId: string;
  readonly label: string;
  readonly scopes: string[];
  readonly keyPrefix: string;
  readonly keyHash: string;
}

interface AuditAndEventInput {
  readonly eventName: string;
  readonly keyId: string;
  readonly gymId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly payload: Record<string, unknown>;
}

/** Intention-revealing write repository strictly storing SHA-256 hashes only (Rule 52). */
@Injectable()
export class SuperadminIntegrationsManagementWriteRepository {
  /** Ensures the canonical active developer_api integration row exists to satisfy FK_plat_int_keys_int_id. */
  async ensureDeveloperApiIntegration(manager: EntityManager): Promise<string> {
    await manager.query(
      `INSERT INTO "platform_integrations" ("provider_key", "display_name", "is_enabled", "config_json")
       VALUES ($1::varchar, 'Developer API', true, '{"type":"API","status":"CONNECTED","health":100,"failedEvents":0}'::jsonb)
       ON CONFLICT ("provider_key") WHERE "deleted_at" IS NULL DO NOTHING`,
      [DEVELOPER_API_PROVIDER_KEY],
    );
    const raw: unknown = await manager.query(
      `SELECT "id" FROM "platform_integrations"
       WHERE "provider_key" = $1::varchar AND "deleted_at" IS NULL LIMIT 1`,
      [DEVELOPER_API_PROVIDER_KEY],
    );
    const id = extractReturningRows<{ id: string }>(raw)[0]?.id;
    if (!id) {
      throw new SuperadminIntegrationAnchorUnavailableException();
    }
    return id;
  }

  /** Inserts one scoped developer API key row storing prefix + SHA-256 hash only (never plaintext). */
  async insertApiKey(
    manager: EntityManager,
    input: InsertApiKeyInput,
  ): Promise<{ id: string; rateLimitLabel: string }> {
    const repo = manager.getRepository(PlatformIntegrationApiKeyEntity);
    const saved = await repo.save(
      repo.create({
        integrationId: input.integrationId,
        gymId: input.gymId,
        label: input.label,
        scopes: input.scopes,
        keyPrefix: input.keyPrefix,
        keyHash: input.keyHash,
        rateLimitLabel: INTEGRATIONS_MANAGEMENT_LIMITS.DEFAULT_RATE_LIMIT_LABEL,
        lastUsedAt: null,
        revokedAt: null,
      }),
    );
    return { id: saved.id, rateLimitLabel: saved.rateLimitLabel };
  }

  /** Writes transactional outbox event and redacted immutable audit log atomically (zero plaintext secrets). */
  async recordEventAndAudit(manager: EntityManager, input: AuditAndEventInput): Promise<void> {
    const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: null,
      aggregateId: input.keyId,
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
      gymId: input.gymId,
      branchId: null,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: 'platform_integration_api_keys',
      entityId: input.keyId,
      oldValue: null,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);
  }
}
