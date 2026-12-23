// RESPONSIBILITY: Wire, raw SQL row, and idempotent command types for release-notes (Rules 78, 82A).
// FLOW: Repos -> Mappers -> Services -> Controllers -> FE Zod schemas 1:1.

/** Release note wire contract matching FE ReleaseNoteSchema strictly. */
export interface ReleaseNoteWire {
  readonly id: string;
  readonly version: string;
  readonly title: string;
  readonly content: string;
  readonly date: string;
  readonly isPublished: boolean;
}

/** Read-only feature-flag projection matching FE FeatureFlagSchema for combined GET response. */
export interface ReleaseNotesFlagProjectionWire {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly isGlobalEnabled: boolean;
  readonly enabledTenantIds: string[];
}

/** Combined GET /api/v1/superadmin/release-notes payload matching FE ListDataSchema strictly. */
export interface ReleaseNotesOverviewPayload {
  readonly flags: ReleaseNotesFlagProjectionWire[];
  readonly notes: ReleaseNoteWire[];
}

/** Raw SQL row projected from MASTER_DB.platform_release_notes. */
export interface RawReleaseNoteRow {
  readonly id: string;
  readonly version: string;
  readonly title: string;
  readonly body: string;
  readonly published_at: Date | null;
  readonly created_at: Date;
  readonly updated_at: Date;
}

/** Raw SQL row projected read-only from MASTER_DB.platform_feature_flags. */
export interface RawFlagProjectionRow {
  readonly id: string;
  readonly flag_key: string;
  readonly is_enabled: boolean;
  readonly description: string | null;
  readonly config_json: Record<string, unknown> | null;
  readonly enabled_tenant_ids: string[] | null;
}

/** Canonical wrapper returned by IdempotencyService-protected command handlers. */
export interface IdempotentReleaseNotesResult<T> {
  readonly replayed: boolean;
  readonly statusCode: number;
  readonly body: {
    readonly success: true;
    readonly message: string;
    readonly data: T;
    readonly requestId: string;
  };
}
