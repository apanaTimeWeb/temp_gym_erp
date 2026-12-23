// RESPONSIBILITY: Centralizes constants, error codes, event names, and query limits for communication-messaging-center (Rules 50, 64).
// FLOW: DTOs, Domain, Repositories, Services, Controllers -> constants -> strict contract parity.

/** Machine-readable 3-part DOMAIN.ENTITY.REASON error codes (Rule 64). */
export const SUPERADMIN_MESSAGES_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'MESSAGE.AUTH.UNAUTHENTICATED',
  TENANT_NOT_FOUND: 'MESSAGE.TENANT.NOT_FOUND',
  INVALID_PAYLOAD: 'MESSAGE.PAYLOAD.INVALID',
  CONFLICT: 'MESSAGE.RECORD.CONFLICT',
} as const);

/** Durable transactional outbox event names (Rule 50). */
export const SUPERADMIN_MESSAGES_EVENTS = Object.freeze({
  QUEUED: 'SUPERADMIN.MESSAGE.QUEUED',
} as const);

/** Supported message channels matching both DB enum and FE schema. */
export const MESSAGE_CHANNEL_VALUES = ['EMAIL', 'SMS', 'WHATSAPP', 'IN_APP'] as const;

/** Supported message lifecycle statuses matching both DB enum and FE schema. */
export const MESSAGE_STATUS_VALUES = ['QUEUED', 'SENT', 'FAILED', 'DRAFT', 'SCHEDULED'] as const;

/** Bounded query ceilings and idempotency metadata (Rule 94). */
export const SUPERADMIN_MESSAGES_LIMITS = Object.freeze({
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_TENANTS_LIST: 200,
  MAX_SUBJECT_LEN: 200,
  MAX_BODY_LEN: 5000,
  IDEMPOTENCY_SCOPE: 'GLOBAL_SUPERADMIN',
  CREATE_ENDPOINT: 'POST /api/v1/superadmin/messaging/messages',
} as const);
