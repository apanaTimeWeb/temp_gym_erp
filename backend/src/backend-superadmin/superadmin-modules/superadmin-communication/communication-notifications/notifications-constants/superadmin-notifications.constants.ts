// RESPONSIBILITY: Centralizes constants, error codes, event names, and query limits for communication-notifications (Rules 50, 64, 111).
// FLOW: DTOs, Domain, Repositories, Services, Controllers -> constants -> strict contract parity.

/** Machine-readable 3-part DOMAIN.ENTITY.REASON error codes (Rule 64). */
export const SUPERADMIN_NOTIFICATIONS_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'NOTIFICATION.AUTH.UNAUTHENTICATED',
  NOT_FOUND: 'NOTIFICATION.RECORD.NOT_FOUND',
  INVALID_PAYLOAD: 'NOTIFICATION.PAYLOAD.INVALID',
  CONFLICT: 'NOTIFICATION.RECORD.CONFLICT',
} as const);

/** Durable transactional outbox event names (Rule 50). */
export const SUPERADMIN_NOTIFICATIONS_EVENTS = Object.freeze({
  READ: 'SUPERADMIN.NOTIFICATION.READ',
  READ_ALL: 'SUPERADMIN.NOTIFICATION.READ_ALL',
} as const);

/** Supported notification severity values matching DB enum and FE Zod schema. */
export const NOTIFICATION_TYPE_VALUES = ['INFO', 'WARNING', 'CRITICAL'] as const;

/** Bounded query ceilings and idempotency scope metadata (Rule 94, 103). */
export const SUPERADMIN_NOTIFICATIONS_LIMITS = Object.freeze({
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 50,
  MAX_LIMIT: 100,
  MAX_READ_ALL_RESPONSE_LIMIT: 100,
  IDEMPOTENCY_SCOPE: 'GLOBAL_SUPERADMIN',
  MARK_READ_ENDPOINT: 'PATCH /api/v1/superadmin/messaging/notifications/:id/read',
  MARK_ALL_READ_ENDPOINT: 'PATCH /api/v1/superadmin/messaging/notifications/read-all',
} as const);
