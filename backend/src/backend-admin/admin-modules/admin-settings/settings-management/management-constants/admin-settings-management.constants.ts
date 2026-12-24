// RESPONSIBILITY: Owns constants, allowlists, error codes, event names, and defaults for settings-management (Rules 50, 64, 95, 107).
// FLOW: DTOs, domain, repositories, services, and mappers -> local settings-management constants.

/** Canonical settings section keys persisted as rows in TENANT_DB.tenant_settings. */
export const SETTINGS_SECTION_KEYS = [
  'profile',
  'notifications',
  'integration',
  'gst',
  'payment',
  'general',
] as const;

/** Union of valid persisted settings section names. */
export type SettingsSectionKey = (typeof SETTINGS_SECTION_KEYS)[number];

/** Local durable domain event names aggregated in src/core/event-registry.constants.ts (Rule 50). */
export const SETTINGS_MANAGEMENT_EVENTS = {
  TENANT_UPDATED: 'SETTINGS.TENANT.UPDATED',
} as const;

/** Audit entity type written to TENANT_DB.audit_logs (Rule 30). */
export const SETTINGS_AUDIT_ENTITY_TYPE = 'tenant_settings';

/** Local machine-readable error codes following 3-part DOMAIN.ENTITY.REASON (Rule 64). */
export const SETTINGS_MANAGEMENT_ERROR_CODES = {
  UNAUTHENTICATED: 'SETTINGS.AUTH.REQUIRED',
  EMPTY_PAYLOAD: 'SETTINGS.PAYLOAD.EMPTY',
  TWO_FACTOR_READ_ONLY: 'SETTINGS.TWO_FACTOR.READ_ONLY',
  INVALID_APP_STORE_URL: 'SETTINGS.URL.APP_STORE_INVALID',
  INVALID_WEBHOOK_URL: 'SETTINGS.URL.WEBHOOK_INVALID',
  QUERY_FAILED: 'SETTINGS.QUERY.FAILED',
  UPDATE_FAILED: 'SETTINGS.UPDATE.FAILED',
} as const;

/** Local i18n keys matching management-locales/{en,hi} JSON bundles (Rule 107). */
export const SETTINGS_I18N_KEYS = {
  SETTINGS_LOADED: 'messages.settings_management.settingsLoaded',
  ROLES_LOADED: 'messages.settings_management.rolesLoaded',
  SETTINGS_UPDATED: 'messages.settings_management.settingsUpdated',
  UNAUTHENTICATED: 'errors.settings_management.unauthenticated',
  EMPTY_PAYLOAD: 'errors.settings_management.emptyPayload',
  TWO_FACTOR_READ_ONLY: 'errors.settings_management.twoFactorReadOnly',
  INVALID_APP_STORE_URL: 'errors.settings_management.invalidAppStoreUrl',
  INVALID_WEBHOOK_URL: 'errors.settings_management.invalidWebhookUrl',
  QUERY_FAILED: 'errors.settings_management.queryFailed',
  UPDATE_FAILED: 'errors.settings_management.updateFailed',
} as const;

/** Canonical GST tax-rate percentage options matching FE TAX_RATE_OPTIONS. */
export const SETTINGS_TAX_RATES = ['0', '5', '12', '18', '28'] as const;

/** Canonical Indian GST state codes (36 entries matching FE GST_STATE_CODES). */
export const SETTINGS_GST_STATE_CODES = [
  '01',
  '02',
  '03',
  '04',
  '05',
  '06',
  '07',
  '08',
  '09',
  '10',
  '11',
  '12',
  '13',
  '14',
  '15',
  '16',
  '17',
  '18',
  '19',
  '20',
  '21',
  '22',
  '23',
  '24',
  '26',
  '27',
  '29',
  '30',
  '31',
  '32',
  '33',
  '34',
  '35',
  '36',
  '37',
  '38',
] as const;

/** Supported business timezones matching FE TIMEZONE_OPTIONS (Rules 71, 124). */
export const SETTINGS_TIMEZONES = ['Asia/Kolkata', 'Asia/Dubai', 'UTC'] as const;

/** Supported workspace language codes matching FE LANGUAGE_OPTIONS (Rule 107). */
export const SETTINGS_LANGUAGES = ['en', 'hi'] as const;

/** Supported display date formats matching FE ADMIN_SETTINGS_DATE_FORMAT_OPTIONS. */
export const SETTINGS_DATE_FORMATS = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'] as const;

/** Supported automated backup frequencies matching FE BACKUP_FREQUENCY_OPTIONS. */
export const SETTINGS_BACKUP_FREQUENCIES = ['daily', 'weekly', 'monthly'] as const;

/** Canonical tenant RBAC roles exposed by read-only roles-permissions reference (Rule 95). */
export const SETTINGS_TENANT_ROLE_CODES = ['MANAGER', 'TRAINER', 'RECEPTIONIST'] as const;

/** Redis cache namespace and TTL (matches FE 5-minute staleTime — Rule 106). */
export const SETTINGS_CACHE_CONFIG = {
  NAMESPACE: 'admin:settings-management',
  KEY_SETTINGS: 'settings',
  TTL_SECONDS: 300,
} as const;

/** Field names encrypted at rest with AES-256-GCM inside JSONB (Rule 53). */
export const SETTINGS_SECRET_STORAGE_KEYS = {
  API_KEY_ENCRYPTED: 'apiKeyEncrypted',
  WEBHOOK_SECRET_ENCRYPTED: 'razorpayWebhookSecretEncrypted',
} as const;

/** Deterministic mask bullet prefix used to detect echoed unchanged masked values. */
export const SETTINGS_MASK_PREFIX = '••••••••';

/** Strict validation regexes mirrored from frontend Zod contracts. */
export const SETTINGS_PATTERNS = {
  PHONE_10_DIGITS: /^\d{10}$/,
  GST_15_ALNUM: /^[A-Za-z0-9]{15}$/,
  TIMEZONE_SAFE: /^[A-Za-z_]+\/[A-Za-z_]+$|^UTC$/,
} as const;
