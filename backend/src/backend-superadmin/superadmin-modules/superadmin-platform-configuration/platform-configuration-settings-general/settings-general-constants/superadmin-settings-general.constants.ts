// RESPONSIBILITY: Local constants, event names, error codes, and sensitivity regex for settings-general (Rules 6, 50, 52).
// FLOW: Domain/Services/Exceptions/Controllers -> SUPERADMIN_SETTINGS_GENERAL_*.

/** Outbox event name registered centrally in EVENT_REGISTRY.SUPERADMIN. */
export const SUPERADMIN_SETTINGS_EVENTS = Object.freeze({
  UPDATED: 'SUPERADMIN.PLATFORM_SETTING.UPDATED',
} as const);

/** Structured 3-part domain error codes for settings-general exceptions. */
export const SUPERADMIN_SETTINGS_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'SETTINGS.AUTH.REQUIRED',
  NOT_FOUND: 'SETTINGS.RECORD.NOT_FOUND',
  INVALID_VALUE: 'SETTINGS.VALUE.INVALID',
} as const);

/** Immutable audit entity type matching MASTER_DB table name. */
export const PLATFORM_SETTING_AUDIT_ENTITY_TYPE = 'platform_settings';

/** Field limits and regex aligned 1:1 with FE isSensitivePlatformSettingKey(). */
export const SUPERADMIN_SETTINGS_LIMITS = Object.freeze({
  MAX_VALUE_LENGTH: 4000,
  MAX_LIST_ROWS: 250,
  SENSITIVE_KEY_PATTERN: /(?:SECRET|TOKEN|PASSWORD|PASSWD|API[_-]?KEY|PRIVATE[_-]?KEY|CREDENTIAL)/i,
} as const);

/** Governance bucket labels rendered for write-only sensitive keys (never leak secrets or ciphertext). */
export const SENSITIVE_GOVERNANCE_STATUS = Object.freeze({
  CONFIGURED: 'Configured',
  NOT_CONFIGURED: 'Not configured',
} as const);

/** Setting data types constrained by CHK_plat_settings_data_type. */
export const PLATFORM_SETTING_DATA_TYPES = ['string', 'number', 'boolean'] as const;
