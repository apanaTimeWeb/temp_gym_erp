// RESPONSIBILITY: Pure mappers projecting feature flag domain models and same-DB rows to FE Zod-compatible shapes (Rules 78, 82A).
// FLOW: Repos -> SuperadminFeaturesManagementMapper -> API JSON envelope (zero raw ORM or PII fields).

import {
  FeatureFlagDomainModel,
  resolveFlagDisplayName,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-domain/superadmin-features-management.domain';

import type {
  FeatureFlagWire,
  FeatureHistoryEntryWire,
  FeatureTenantOptionWire,
  RawFeatureFlagWithOverridesRow,
  RawFeatureHistoryRow,
  RawFeatureTenantRow,
  RawReleaseNoteProjectionRow,
  ReleaseNoteProjectionWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-types/superadmin-features-management.types';

/** Pure static mapper enforcing 1:1 parity with frontend_superadmin feature-management schemas. */
export class SuperadminFeaturesManagementMapper {
  /** Maps an aggregated SQL global flag row into pure FeatureFlagDomainModel. */
  static toDomain(row: RawFeatureFlagWithOverridesRow): FeatureFlagDomainModel {
    return new FeatureFlagDomainModel(
      row.id,
      row.flag_key,
      resolveFlagDisplayName(row.config_json, row.flag_key),
      row.description ?? '',
      Boolean(row.is_enabled),
      Array.isArray(row.enabled_tenant_ids) ? [...row.enabled_tenant_ids] : [],
      new Date(row.created_at),
      new Date(row.updated_at),
    );
  }

  /** Projects FeatureFlagDomainModel strictly to FE FeatureFlagSchema wire contract. */
  static toFlagWire(domain: FeatureFlagDomainModel): FeatureFlagWire {
    return {
      id: domain.id,
      name: domain.name,
      description: domain.description,
      isGlobalEnabled: domain.isGlobalEnabled,
      enabledTenantIds: [...domain.enabledTenantIds],
    };
  }

  /** Projects read-only MASTER_DB.platform_release_notes row to FE ReleaseNoteSchema. */
  static toReleaseNoteWire(row: RawReleaseNoteProjectionRow): ReleaseNoteProjectionWire {
    const published = row.published_at !== null;
    const effectiveDate = row.published_at ?? row.created_at;
    return {
      id: row.id,
      version: row.version,
      title: row.title,
      content: row.body,
      date: new Date(effectiveDate).toISOString(),
      isPublished: published,
    };
  }

  /** Projects read-only MASTER_DB.platform_gyms row to FE tenant selector schema (zero PII). */
  static toTenantWire(row: RawFeatureTenantRow): FeatureTenantOptionWire {
    return {
      id: row.id,
      name: row.gym_name,
      plan: row.plan_label,
    };
  }

  /** Projects audit_logs row to FE SuperadminFeatureHistoryEntrySchema (zero email/raw payload). */
  static toHistoryWire(row: RawFeatureHistoryRow): FeatureHistoryEntryWire {
    const actorLabel =
      row.full_name && row.full_name.trim().length > 0 ? row.full_name.trim() : row.actor_role;
    return {
      id: row.id,
      action: row.action,
      user: actorLabel,
      timestamp: new Date(row.created_at).toISOString(),
    };
  }
}
