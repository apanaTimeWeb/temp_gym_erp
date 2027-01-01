// RESPONSIBILITY: Defines pagination bounds, channel filter allowlist, cache config, error codes, and safe messages for communications-history (Rules 5, 46, 95).
// FLOW: history DTOs, domain, services, repos, and exceptions -> single source of module constants.

/** Pagination and filter bounds mirroring frontend COMM_ITEMS_PER_PAGE = 10. */
export const HISTORY_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_SEARCH_LENGTH: 100,
} as const;

/** Accepted channel filter strings from frontend URL state (includes unsupported sms/push returning 0 rows honestly). */
export const HISTORY_CHANNEL_FILTER_VALUES = [
  'whatsapp',
  'email',
  'sms',
  'push',
] as const;

/** Supported persisted DB channel values inside TENANT_DB.manager_campaigns. */
export const HISTORY_WIRE_CHANNEL_VALUES = ['whatsapp', 'email'] as const;

/** Redis cache namespace and TTL settings. */
export const HISTORY_CACHE_CONFIG = {
  NAMESPACE: 'manager-comm-history',
  TTL_SECONDS: 60,
} as const;

/** Fallback metadata defaults. */
export const HISTORY_DEFAULTS = {
  TIMEZONE: 'Asia/Kolkata',
  SENDER_LABEL: 'Manager',
} as const;

/** Canonical DOMAIN.ENTITY.REASON error codes. */
export const HISTORY_ERROR_CODES = {
  UNAUTHENTICATED: 'COMM.HISTORY.UNAUTHENTICATED',
  QUERY_FAILED: 'COMM.HISTORY.QUERY_FAILED',
} as const;

/** Default safe public API messages (localized via co-located EN/HI JSON files). */
export const HISTORY_MESSAGES = {
  CAMPAIGNS_FETCHED: 'Campaign history fetched successfully.',
  KPIS_FETCHED: 'Communication KPIs fetched successfully.',
} as const;
