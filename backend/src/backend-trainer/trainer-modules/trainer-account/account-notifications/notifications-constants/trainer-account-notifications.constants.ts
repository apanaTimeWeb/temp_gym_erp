// RESPONSIBILITY: Centralizes immutable notification constants, bounds, event names, error codes, and message keys (Rules 5, 50, 64, 95, 107).
// FLOW: Controllers / DTOs / Services / Repositories / Exceptions -> immutable constants.

/** Canonical notification type IDs matched 1:1 to FE TRAINER_NOTIFICATIONS_TYPE_IDS (Rule 95). */
export const TRAINER_NOTIFICATION_TYPES = ['MEMBER', 'WORKOUT', 'SYSTEM', 'ATTENDANCE'] as const;

/** Allowed category filter values including ALL sentinel. */
export const TRAINER_NOTIFICATION_TYPE_FILTERS = ['ALL', ...TRAINER_NOTIFICATION_TYPES] as const;

/** Allowed read-state filter values matching FE URL param `filter`. */
export const TRAINER_NOTIFICATION_READ_FILTERS = ['all', 'unread'] as const;

/** Canonical endpoint identifiers stored in TENANT_DB.idempotency_keys (Rule 103). */
export const TRAINER_NOTIFICATIONS_ENDPOINTS = {
  LIST: 'GET:/api/v1/trainer/notifications',
  MARK_READ: (id: string): string => `PATCH:/api/v1/trainer/trainer_notifications/${id}/read`,
  MARK_ALL_READ: 'PATCH:/api/v1/trainer/trainer_notifications/read-all',
} as const;

/** Local domain event names mirrored in host src/core/event-registry.constants.ts (Rule 50). */
export const TRAINER_NOTIFICATIONS_EVENTS = {
  READ: 'TRAINER_NOTIFICATIONS.NOTIFICATION.READ',
  READ_ALL: 'TRAINER_NOTIFICATIONS.NOTIFICATION.READ_ALL',
} as const;

/** Machine-readable error codes following DOMAIN.ENTITY.REASON (Rule 64). */
export const TRAINER_NOTIFICATIONS_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_NOTIFICATIONS.AUTH.REQUIRED',
  NOT_FOUND: 'TRAINER_NOTIFICATIONS.ITEM.NOT_FOUND',
} as const;

/** Pagination and search bounds matched 1:1 to FE MSW handler (Rule 3 & Rule 94). */
export const TRAINER_NOTIFICATIONS_BOUNDS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MIN_LIMIT: 1,
  MAX_LIMIT: 100,
  MAX_SEARCH_LENGTH: 120,
} as const;

/** Default type label assigned when TENANT_DB.notifications lacks a dedicated `type` column. */
export const TRAINER_NOTIFICATIONS_DEFAULTS = {
  TYPE: 'SYSTEM' as const,
  AUDIT_ENTITY: 'notifications',
} as const;

/** Localized i18n message keys resolved via co-located EN/HI locale bundles (Rule 107). */
export const TRAINER_NOTIFICATIONS_MESSAGE_KEYS = {
  LIST_LOADED: 'trainer-account-notifications-messages.listLoaded',
  MARKED_READ: 'trainer-account-notifications-messages.markedRead',
  MARKED_ALL_READ: 'trainer-account-notifications-messages.markedAllRead',
  UNAUTHENTICATED: 'trainer-account-notifications-errors.unauthenticated',
  NOT_FOUND: 'trainer-account-notifications-errors.notFound',
} as const;

/** Safe English fallback messages (mirrored 1:1 in EN locale JSON). */
export const TRAINER_NOTIFICATIONS_MESSAGES = {
  LIST_LOADED: 'Notifications loaded.',
  MARKED_READ: 'Notification marked as read.',
  MARKED_ALL_READ: 'All notifications marked as read.',
  UNAUTHENTICATED: 'Authentication is required to access trainer notifications.',
  NOT_FOUND: 'Notification not found.',
} as const;
