// RESPONSIBILITY: Local constants, event names, and error codes for white-labeling-settings (Rules 6, 50).
// FLOW: Domain/Services/Exceptions/Controllers -> SUPERADMIN_WHITE_LABEL_*.

/** Outbox event name registered centrally in EVENT_REGISTRY.SUPERADMIN. */
export const SUPERADMIN_WHITE_LABEL_EVENTS = Object.freeze({
  STATUS_UPDATED: 'SUPERADMIN.CUSTOM_DOMAIN.STATUS_UPDATED',
} as const);

/** Structured 3-part domain error codes for white-labeling exceptions. */
export const SUPERADMIN_WHITE_LABEL_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'WHITE_LABEL.AUTH.REQUIRED',
  NOT_FOUND: 'WHITE_LABEL.DOMAIN.NOT_FOUND',
} as const);

/** Immutable audit entity type matching MASTER_DB table name. */
export const WHITE_LABEL_AUDIT_ENTITY_TYPE = 'platform_custom_domains';

/** Bounded query & validation limits. */
export const WHITE_LABEL_LIMITS = Object.freeze({
  MAX_LIST_ROWS: 500,
  MAX_SEARCH_LENGTH: 120,
} as const);
