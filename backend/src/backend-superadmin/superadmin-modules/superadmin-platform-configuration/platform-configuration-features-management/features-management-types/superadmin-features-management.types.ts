// RESPONSIBILITY: Wire, repository-row, and idempotent result types for features-management (Rules 78, 82A).
// FLOW: Repos -> Domain/Mappers -> Services -> Controllers -> FE Zod schemas 1:1.

/** Feature flag wire shape matching FE FeatureFlagSchema strictly. */
export interface FeatureFlagWire {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly isGlobalEnabled: boolean;
  readonly enabledTenantIds: string[];
}

/** Read-only release note projection matching FE ReleaseNoteSchema strictly. */
export interface ReleaseNoteProjectionWire {
  readonly id: string;
  readonly version: string;
  readonly title: string;
  readonly content: string;
  readonly date: string;
  readonly isPublished: boolean;
}

/** Read-only active tenant option matching FE SuperadminPlatformConfigurationFeaturesTenantSchema. */
export interface FeatureTenantOptionWire {
  readonly id: string;
  readonly name: string;
  readonly plan: string;
}

/** Change history entry matching FE SuperadminFeatureHistoryEntrySchema strictly. */
export interface FeatureHistoryEntryWire {
  readonly id: string;
  readonly action: string;
  readonly user: string;
  readonly timestamp: string;
}

/** Combined payload returned by GET /api/v1/superadmin/features. */
export interface FeaturesOverviewPayload {
  readonly flags: FeatureFlagWire[];
  readonly notes: ReleaseNoteProjectionWire[];
}

/** Raw SQL row returned for a global feature flag aggregated with active per-gym canary overrides. */
export interface RawFeatureFlagWithOverridesRow {
  readonly id: string;
  readonly flag_key: string;
  readonly is_enabled: boolean;
  readonly description: string | null;
  readonly config_json: Record<string, unknown> | null;
  readonly enabled_tenant_ids: string[] | null;
  readonly created_at: Date;
  readonly updated_at: Date;
}

/** Raw SQL row projected from MASTER_DB.platform_release_notes (read-only same-DB join). */
export interface RawReleaseNoteProjectionRow {
  readonly id: string;
  readonly version: string;
  readonly title: string;
  readonly body: string;
  readonly published_at: Date | null;
  readonly created_at: Date;
}

/** Raw SQL row projected from MASTER_DB.platform_gyms (read-only same-DB join). */
export interface RawFeatureTenantRow {
  readonly id: string;
  readonly gym_name: string;
  readonly plan_label: string;
}

/** Raw SQL row projected from MASTER_DB.audit_logs LEFT JOIN users (zero email/raw payload). */
export interface RawFeatureHistoryRow {
  readonly id: string;
  readonly action: string;
  readonly actor_role: string;
  readonly full_name: string | null;
  readonly created_at: Date;
}

/** Canonical wrapper returned by IdempotencyService-protected command handlers. */
export interface IdempotentFeaturesCommandResult<T> {
  readonly replayed: boolean;
  readonly statusCode: number;
  readonly body: {
    readonly success: true;
    readonly message: string;
    readonly data: T;
    readonly requestId: string;
  };
}
