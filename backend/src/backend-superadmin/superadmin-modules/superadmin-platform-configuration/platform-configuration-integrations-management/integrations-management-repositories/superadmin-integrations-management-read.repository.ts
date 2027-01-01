// RESPONSIBILITY: Parameterized MASTER_DB read queries for integrations, webhooks outbox, active tenants, and masked API keys (Rules 7, 29, 52, 53).
// FLOW: QueryService / Orchestrator -> SuperadminIntegrationsManagementReadRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { INTEGRATIONS_MANAGEMENT_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-constants/superadmin-integrations-management.constants';
import { SuperadminIntegrationsManagementMapper } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-mappers/superadmin-integrations-management.mapper';

import type {
  IntegrationApiKeyWire,
  IntegrationConnectionWire,
  IntegrationTenantWire,
  IntegrationWebhookWire,
  RawIntegrationApiKeyRow,
  RawIntegrationRow,
  RawIntegrationTenantRow,
  RawWebhookOutboxRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-types/superadmin-integrations-management.types';
import type { EntityManager } from 'typeorm';

/** Read repository strictly excluding api_secret_encrypted, key_hash, and gym owner PII. */
@Injectable()
export class SuperadminIntegrationsManagementReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Lists active gyms for developer API key tenant dropdown (zero owner PII). */
  async listActiveTenants(): Promise<IntegrationTenantWire[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "gym_name"
       FROM "platform_gyms"
       WHERE "deleted_at" IS NULL
       ORDER BY "gym_name" ASC, "id" ASC
       LIMIT $1`,
      [INTEGRATIONS_MANAGEMENT_LIMITS.MAX_TENANTS],
    );
    return extractReturningRows<RawIntegrationTenantRow>(raw).map((r) =>
      SuperadminIntegrationsManagementMapper.toTenantWire(r),
    );
  }

  /** Fetches one active gym tenant record by UUID inside an optional transaction. */
  async findActiveTenantById(
    tenantId: string,
    manager?: EntityManager,
  ): Promise<IntegrationTenantWire | null> {
    const exec = manager ?? (await this.masterDb.getDataSource());
    const raw: unknown = await exec.query(
      `SELECT "id", "gym_name"
       FROM "platform_gyms"
       WHERE "id" = $1::uuid AND "deleted_at" IS NULL
       LIMIT 1`,
      [tenantId],
    );
    const row = extractReturningRows<RawIntegrationTenantRow>(raw)[0];
    return row ? SuperadminIntegrationsManagementMapper.toTenantWire(row) : null;
  }

  /** Lists active configured integrations omitting encrypted secret ciphertext. */
  async listIntegrations(): Promise<IntegrationConnectionWire[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "provider_key", "display_name", "is_enabled", "config_json"
       FROM "platform_integrations"
       WHERE "deleted_at" IS NULL
       ORDER BY "display_name" ASC, "id" ASC
       LIMIT $1`,
      [INTEGRATIONS_MANAGEMENT_LIMITS.MAX_INTEGRATIONS],
    );
    return extractReturningRows<RawIntegrationRow>(raw).map((r) =>
      SuperadminIntegrationsManagementMapper.toIntegrationWire(r),
    );
  }

  /** Reads real webhook/integration outbox deliveries (empty array when none exist; never fakes rows). */
  async listWebhookOutbox(): Promise<IntegrationWebhookWire[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "event_name", "status", "attempts", "occurred_at", "published_at"
       FROM "events_outbox"
       WHERE "event_name" LIKE 'WEBHOOK.%' OR "event_name" LIKE 'SUPERADMIN.INTEGRATION%'
       ORDER BY "occurred_at" DESC, "id" DESC
       LIMIT $1`,
      [INTEGRATIONS_MANAGEMENT_LIMITS.MAX_WEBHOOKS],
    );
    return extractReturningRows<RawWebhookOutboxRow>(raw).map((r) =>
      SuperadminIntegrationsManagementMapper.toWebhookWire(r),
    );
  }

  /** Lists masked developer API keys joined with owning gym name (never selects key_hash). */
  async listApiKeys(): Promise<IntegrationApiKeyWire[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT k."id", g."gym_name", k."label", k."revoked_at", k."last_used_at", k."rate_limit_label"
       FROM "platform_integration_api_keys" k
       LEFT JOIN "platform_gyms" g ON g."id" = k."gym_id" AND g."deleted_at" IS NULL
       WHERE k."deleted_at" IS NULL
       ORDER BY k."created_at" DESC, k."id" DESC
       LIMIT $1`,
      [INTEGRATIONS_MANAGEMENT_LIMITS.MAX_KEYS],
    );
    return extractReturningRows<RawIntegrationApiKeyRow>(raw).map((r) =>
      SuperadminIntegrationsManagementMapper.toApiKeyWire(r),
    );
  }
}
