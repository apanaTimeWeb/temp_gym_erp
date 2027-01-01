// RESPONSIBILITY: Parameterized MASTER_DB read queries for feature flags, canary overrides, notes/tenants projections, and flag audit history (Rules 7, 29, 92).
// FLOW: QueryService / Orchestrator -> SuperadminFeaturesManagementReadRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import {
  FEATURE_FLAG_AUDIT_ENTITY_TYPE,
  FEATURES_MANAGEMENT_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-constants/superadmin-features-management.constants';
import { SuperadminFeaturesManagementMapper } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-mappers/superadmin-features-management.mapper';

import type { FeatureFlagDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-domain/superadmin-features-management.domain';
import type {
  FeatureHistoryEntryWire,
  FeatureTenantOptionWire,
  RawFeatureFlagWithOverridesRow,
  RawFeatureHistoryRow,
  RawFeatureTenantRow,
  RawReleaseNoteProjectionRow,
  ReleaseNoteProjectionWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-types/superadmin-features-management.types';
import type { EntityManager } from 'typeorm';

/** Read repository owning all SELECT queries for features-management (zero sibling table writes). */
@Injectable()
export class SuperadminFeaturesManagementReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Lists active global feature flags aggregated with active per-gym canary overrides. */
  async listFlagsWithOverrides(): Promise<FeatureFlagDomainModel[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT
         g."id",
         g."flag_key",
         g."is_enabled",
         g."description",
         g."config_json",
         g."created_at",
         g."updated_at",
         COALESCE(array_agg(o."gym_id" ORDER BY o."gym_id") FILTER (WHERE o."gym_id" IS NOT NULL), '{}') AS "enabled_tenant_ids"
       FROM "platform_feature_flags" g
       LEFT JOIN "platform_feature_flags" o
         ON o."flag_key" = g."flag_key"
        AND o."gym_id" IS NOT NULL
        AND o."is_enabled" = true
        AND o."deleted_at" IS NULL
       WHERE g."gym_id" IS NULL
         AND g."deleted_at" IS NULL
       GROUP BY g."id"
       ORDER BY g."created_at" DESC, g."flag_key" ASC
       LIMIT $1`,
      [FEATURES_MANAGEMENT_LIMITS.MAX_FLAGS_LIST],
    );
    return extractReturningRows<RawFeatureFlagWithOverridesRow>(raw).map((row) =>
      SuperadminFeaturesManagementMapper.toDomain(row),
    );
  }

  /** Fetches one active global feature flag with active canary gym IDs (optional tx manager). */
  async findGlobalFlagById(
    flagId: string,
    manager?: EntityManager,
  ): Promise<FeatureFlagDomainModel | null> {
    const executor = manager ?? (await this.masterDb.getDataSource());
    const raw: unknown = await executor.query(
      `SELECT
         g."id",
         g."flag_key",
         g."is_enabled",
         g."description",
         g."config_json",
         g."created_at",
         g."updated_at",
         COALESCE(array_agg(o."gym_id" ORDER BY o."gym_id") FILTER (WHERE o."gym_id" IS NOT NULL), '{}') AS "enabled_tenant_ids"
       FROM "platform_feature_flags" g
       LEFT JOIN "platform_feature_flags" o
         ON o."flag_key" = g."flag_key"
        AND o."gym_id" IS NOT NULL
        AND o."is_enabled" = true
        AND o."deleted_at" IS NULL
       WHERE g."id" = $1::uuid
         AND g."gym_id" IS NULL
         AND g."deleted_at" IS NULL
       GROUP BY g."id"`,
      [flagId],
    );
    const row = extractReturningRows<RawFeatureFlagWithOverridesRow>(raw)[0];
    return row ? SuperadminFeaturesManagementMapper.toDomain(row) : null;
  }

  /** Checks whether an active global flag already occupies the given flag_key. */
  async existsGlobalFlagKey(flagKey: string): Promise<boolean> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT 1 FROM "platform_feature_flags"
       WHERE "flag_key" = $1::varchar AND "gym_id" IS NULL AND "deleted_at" IS NULL
       LIMIT 1`,
      [flagKey],
    );
    return extractReturningRows<Record<string, unknown>>(raw).length > 0;
  }

  /** Read-only same-DB projection of MASTER_DB.platform_release_notes (owned by release-notes sibling). */
  async listReleaseNotesProjection(): Promise<ReleaseNoteProjectionWire[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "version", "title", "body", "published_at", "created_at"
       FROM "platform_release_notes"
       WHERE "deleted_at" IS NULL
       ORDER BY COALESCE("published_at", "created_at") DESC, "id" ASC
       LIMIT $1`,
      [FEATURES_MANAGEMENT_LIMITS.MAX_NOTES_PROJECTION],
    );
    return extractReturningRows<RawReleaseNoteProjectionRow>(raw).map((row) =>
      SuperadminFeaturesManagementMapper.toReleaseNoteWire(row),
    );
  }

  /** Read-only same-DB projection of active gyms for canary rollout selector (zero PII). */
  async listActiveTenants(): Promise<FeatureTenantOptionWire[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "gym_name", "plan_label"
       FROM "platform_gyms"
       WHERE "deleted_at" IS NULL
       ORDER BY "gym_name" ASC, "id" ASC
       LIMIT $1`,
      [FEATURES_MANAGEMENT_LIMITS.MAX_TENANTS_LIST],
    );
    return extractReturningRows<RawFeatureTenantRow>(raw).map((row) =>
      SuperadminFeaturesManagementMapper.toTenantWire(row),
    );
  }

  /** Validates that requested canary gym UUIDs exist and are active in MASTER_DB.platform_gyms. */
  async findActiveTenantIds(
    tenantIds: readonly string[],
    manager?: EntityManager,
  ): Promise<string[]> {
    if (tenantIds.length === 0) return [];
    const executor = manager ?? (await this.masterDb.getDataSource());
    const raw: unknown = await executor.query(
      `SELECT "id" FROM "platform_gyms"
       WHERE "id" = ANY($1::uuid[]) AND "deleted_at" IS NULL`,
      [tenantIds],
    );
    return extractReturningRows<{ id: string }>(raw).map((row) => row.id.toLowerCase());
  }

  /** Fetches change audit history for a single feature flag without exposing user emails or raw JSON secrets. */
  async getFlagHistory(flagId: string): Promise<FeatureHistoryEntryWire[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT a."id", a."action", a."actor_role", u."full_name", a."created_at"
       FROM "audit_logs" a
       LEFT JOIN "users" u
         ON u."id"::text = a."actor_id"
        AND u."deleted_at" IS NULL
       WHERE a."entity_type" = $1::varchar
         AND a."entity_id" = $2::varchar
       ORDER BY a."created_at" DESC, a."id" DESC
       LIMIT $3`,
      [FEATURE_FLAG_AUDIT_ENTITY_TYPE, flagId, FEATURES_MANAGEMENT_LIMITS.MAX_HISTORY_LIST],
    );
    return extractReturningRows<RawFeatureHistoryRow>(raw).map((row) =>
      SuperadminFeaturesManagementMapper.toHistoryWire(row),
    );
  }
}
