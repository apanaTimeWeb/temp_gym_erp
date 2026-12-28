// RESPONSIBILITY: Defines bounds, enum wire mappings, regex patterns, cache config, error codes, and safe messages for communications-churn-recovery (Rules 5, 46, 95).
// FLOW: churn-recovery DTOs, domain, services, repos, and exceptions -> single source of module constants.

/** Input bounds mirroring frontend winBackMessageRequestSchema 1:1. */
export const CHURN_RECOVERY_LIMITS = {
  MIN_SUBJECT_EMAIL_LENGTH: 3,
  MAX_SUBJECT_LENGTH: 160,
  MIN_MESSAGE_LENGTH: 10,
  MAX_MESSAGE_LENGTH: 2000,
  MAX_MEMBER_NAME_LENGTH: 120,
  MAX_EMAIL_LENGTH: 254,
  MAX_PHONE_LENGTH: 32,
  MAX_SEARCH_LENGTH: 100,
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 100,
  MAX_LIMIT: 100,
} as const;

/** Canonical frontend wire values for churn reason filter/display. */
export const CHURN_REASON_WIRE_VALUES = [
  'price',
  'relocation',
  'schedule',
  'personal',
  'dissatisfied',
  'unknown',
] as const;

/** Canonical frontend wire values for win-back communication channels. */
export const WIN_BACK_CHANNEL_WIRE_VALUES = ['whatsapp', 'email'] as const;

/** Canonical frontend wire values for win-back template tiers. */
export const WIN_BACK_TIER_WIRE_VALUES = ['7_days', '30_days', '90_days', 'custom'] as const;

/** Validation regex patterns. */
export const CHURN_RECOVERY_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;

/** Redis cache namespace and TTL settings. */
export const CHURN_RECOVERY_CACHE_CONFIG = {
  NAMESPACE: 'manager-comm-churn-recovery',
  LIST_VERSION_KEY: 'list:ver',
  TTL_SECONDS: 60,
} as const;

/** Audit entity identifier stored in TENANT_DB.audit_logs.entity_type. */
export const CHURN_RECOVERY_AUDIT_ENTITY = 'win_back_outreach';

/** Fixed wire labels preserving frontend schema compatibility without fabricating history records. */
export const WIN_BACK_CAMPAIGN_LABELS = {
  SEGMENT: 'expired',
  SEGMENT_LABEL: 'Win-Back (Lost)',
  TITLE_PREFIX: 'Win-Back: ',
  DEFAULT_SENDER: 'Manager',
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
  UNSPECIFIED_PLAN: 'UNSPECIFIED',
} as const;

/** Canonical DOMAIN.ENTITY.REASON error codes. */
export const CHURN_RECOVERY_ERROR_CODES = {
  UNAUTHENTICATED: 'COMM.CHURN_RECOVERY.UNAUTHENTICATED',
  INVALID_MEMBER_ID: 'COMM.CHURN_RECOVERY.INVALID_MEMBER_ID',
  MEMBER_NOT_FOUND: 'COMM.CHURN_RECOVERY.MEMBER_NOT_FOUND',
  SUBJECT_REQUIRED: 'COMM.CHURN_RECOVERY.SUBJECT_REQUIRED',
  CONTACT_MISSING: 'COMM.CHURN_RECOVERY.CONTACT_MISSING',
  VALIDATION_FAILED: 'COMM.CHURN_RECOVERY.VALIDATION_FAILED',
  QUERY_FAILED: 'COMM.CHURN_RECOVERY.QUERY_FAILED',
  MUTATION_FAILED: 'COMM.CHURN_RECOVERY.MUTATION_FAILED',
} as const;

/** Default safe public API messages (localized via co-located EN/HI JSON files). */
export const CHURN_RECOVERY_MESSAGES = {
  WIN_BACK_QUEUED: 'Win-back outreach queued for delivery.',
  CHURNED_FETCHED: 'Churned members fetched successfully.',
  KPIS_FETCHED: 'Churn recovery KPIs fetched successfully.',
} as const;
