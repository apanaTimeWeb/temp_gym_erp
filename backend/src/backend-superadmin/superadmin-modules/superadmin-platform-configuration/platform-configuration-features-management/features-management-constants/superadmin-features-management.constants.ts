// RESPONSIBILITY: Local constants, limits, regexes, error codes, and event names for features-management (Rules 50, 64, 95).
// FLOW: DTOs / Domain / Exceptions / Repos / Orchestrator -> shared submodule constants.

/** Canonical 3-part durable domain event names emitted by features-management (Rule 50). */
export const SUPERADMIN_FEATURES_EVENTS = Object.freeze({
  FLAG_CREATED: 'SUPERADMIN.FEATURE_FLAG.CREATED',
  FLAG_UPDATED: 'SUPERADMIN.FEATURE_FLAG.UPDATED',
  FLAG_TOGGLED: 'SUPERADMIN.FEATURE_FLAG.TOGGLED',
  FLAG_DELETED: 'SUPERADMIN.FEATURE_FLAG.DELETED',
} as const);

/** Canonical 3-part error codes for features-management exceptions (Rule 64). */
export const SUPERADMIN_FEATURES_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'SUPERADMIN.FEATURE_FLAG.UNAUTHENTICATED',
  NOT_FOUND: 'SUPERADMIN.FEATURE_FLAG.NOT_FOUND',
  DUPLICATE_KEY: 'SUPERADMIN.FEATURE_FLAG.DUPLICATE_KEY',
  INVALID_TENANTS: 'SUPERADMIN.FEATURE_FLAG.INVALID_TENANTS',
  INVALID_KEY: 'SUPERADMIN.FEATURE_FLAG.INVALID_KEY',
  INVALID_PAYLOAD: 'SUPERADMIN.FEATURE_FLAG.INVALID_PAYLOAD',
} as const);

/** Operational bounds preventing unbounded queries and oversized payloads. */
export const FEATURES_MANAGEMENT_LIMITS = Object.freeze({
  MAX_FLAGS_LIST: 500,
  MAX_NOTES_PROJECTION: 200,
  MAX_TENANTS_LIST: 500,
  MAX_HISTORY_LIST: 200,
  MAX_ENABLED_TENANTS: 500,
  MAX_NAME_LENGTH: 120,
  MAX_DESCRIPTION_LENGTH: 240,
  MAX_FLAG_KEY_LENGTH: 100,
} as const);

/** Strict allowlist for derived or explicit snake_case feature flag keys. */
export const FEATURE_FLAG_KEY_PATTERN = /^[a-z][a-z0-9_]{1,99}$/;

/** Audit entity_type marker scoping flag history reads and immutable audit logs. */
export const FEATURE_FLAG_AUDIT_ENTITY_TYPE = 'platform_feature_flags';
