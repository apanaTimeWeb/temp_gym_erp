// RESPONSIBILITY: Defines bounds, enum wire arrays, cache config, error codes, and safe messages for communications-compose (Rules 5, 46, 95).
// FLOW: compose DTOs, domain, services, repos, and exceptions -> single source of module constants.

/** Input bounds mirroring frontend sendCampaignRequestSchema 1:1. */
export const COMPOSE_LIMITS = {
  MIN_TITLE_LENGTH: 2,
  MAX_TITLE_LENGTH: 120,
  MAX_SEGMENT_LABEL_LENGTH: 120,
  MAX_SUBJECT_LENGTH: 160,
  MIN_MESSAGE_LENGTH: 1,
  MAX_MESSAGE_LENGTH: 2000,
  MAX_CUSTOM_RECIPIENT_COUNT: 100000,
  EXPIRING_7_DAYS_WINDOW: 7,
  EXPIRING_30_DAYS_WINDOW: 30,
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 100,
  MAX_LIMIT: 100,
} as const;

/** Canonical frontend wire values for communication channels. */
export const COMPOSE_CHANNEL_WIRE_VALUES = ['whatsapp', 'email'] as const;

/** Canonical frontend wire values for target member segments. */
export const COMPOSE_SEGMENT_WIRE_VALUES = [
  'all_active',
  'expiring_7_days',
  'expiring_30_days',
  'expired',
  'pending_payment',
  'custom',
] as const;

/** Redis cache namespace and TTL settings. */
export const COMPOSE_CACHE_CONFIG = {
  NAMESPACE: 'manager-comm-compose',
  TTL_SECONDS: 60,
} as const;

/** Audit entity identifier stored in TENANT_DB.audit_logs.entity_type. */
export const COMPOSE_AUDIT_ENTITY = 'manager_campaign';

/** Fallback metadata defaults. */
export const COMPOSE_DEFAULTS = {
  SENDER_LABEL: 'Manager',
  TIMEZONE: 'Asia/Kolkata',
  CURRENCY: 'INR',
} as const;

/** Canonical DOMAIN.ENTITY.REASON error codes. */
export const COMPOSE_ERROR_CODES = {
  UNAUTHENTICATED: 'COMM.COMPOSE.UNAUTHENTICATED',
  INVALID_SEGMENT: 'COMM.COMPOSE.INVALID_SEGMENT',
  SUBJECT_REQUIRED: 'COMM.COMPOSE.SUBJECT_REQUIRED',
  INVALID_RECIPIENT_COUNT: 'COMM.COMPOSE.INVALID_RECIPIENT_COUNT',
  QUERY_FAILED: 'COMM.COMPOSE.QUERY_FAILED',
  MUTATION_FAILED: 'COMM.COMPOSE.MUTATION_FAILED',
} as const;

/** Default safe public API messages (localized via co-located EN/HI JSON files). */
export const COMPOSE_MESSAGES = {
  SEGMENT_FETCHED: 'Segment recipients fetched successfully.',
  CAMPAIGN_QUEUED: 'Campaign queued for delivery.',
} as const;
