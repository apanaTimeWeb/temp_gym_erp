// RESPONSIBILITY: Defines limits, enum wire allowlists, regex patterns, cache config, error codes, and safe messages for notifications-inbox (Rules 5, 46, 95).
// FLOW: notifications-inbox DTOs, domain, services, repos, and exceptions -> single source of module constants.

/** Pagination and search bounds. */
export const NOTIFS_INBOX_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 50,
  MAX_LIMIT: 100,
  MAX_SEARCH_LENGTH: 120,
} as const;

/** Accepted frontend notification type filter values. */
export const NOTIFS_INBOX_TYPE_VALUES = [
  'SYSTEM',
  'PAYMENT',
  'EXPIRY',
  'ATTENDANCE',
  'INQUIRY',
  'ANNOUNCEMENT',
] as const;

/** Accepted frontend notification priority filter values. */
export const NOTIFS_INBOX_PRIORITY_VALUES = ['HIGH', 'MEDIUM', 'LOW'] as const;

/** Accepted frontend notification read-status filter values. */
export const NOTIFS_INBOX_STATUS_VALUES = ['UNREAD', 'READ'] as const;

/** Validation regex patterns. */
export const NOTIFS_INBOX_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;

/** Redis cache namespace and TTL settings. */
export const NOTIFS_INBOX_CACHE_CONFIG = {
  NAMESPACE: 'manager-notifs-inbox',
  LIST_VERSION_KEY: 'inbox:ver',
  TTL_SECONDS: 45,
} as const;

/** Audit entity identifier stored in TENANT_DB.audit_logs.entity_type. */
export const NOTIFS_INBOX_AUDIT_ENTITY = 'notification';

/** Fallback metadata defaults. */
export const NOTIFS_INBOX_DEFAULTS = {
  TIMEZONE: 'Asia/Kolkata',
  DEFAULT_TYPE: 'SYSTEM',
} as const;

/** Canonical DOMAIN.ENTITY.REASON error codes. */
export const NOTIFS_INBOX_ERROR_CODES = {
  UNAUTHENTICATED: 'COMM.NOTIFICATION.UNAUTHENTICATED',
  INVALID_ID: 'COMM.NOTIFICATION.INVALID_ID',
  NOT_FOUND: 'COMM.NOTIFICATION.NOT_FOUND',
  QUERY_FAILED: 'COMM.NOTIFICATION.QUERY_FAILED',
  MUTATION_FAILED: 'COMM.NOTIFICATION.MUTATION_FAILED',
} as const;

/** Default safe public API messages (localized via co-located EN/HI JSON files). */
export const NOTIFS_INBOX_MESSAGES = {
  FETCHED: 'Notifications fetched successfully.',
  KPIS_FETCHED: 'Notification KPIs fetched successfully.',
  MARKED_READ: 'Notification marked as read.',
  ALL_MARKED_READ: 'All notifications marked as read.',
  DELETED: 'Notification dismissed.',
} as const;
