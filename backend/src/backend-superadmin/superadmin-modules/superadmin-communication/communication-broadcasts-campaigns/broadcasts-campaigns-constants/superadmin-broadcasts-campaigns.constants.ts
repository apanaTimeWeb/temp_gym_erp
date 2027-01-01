// RESPONSIBILITY: Centralizes constants, error codes, event names, and query limits for communication-broadcasts-campaigns (Rules 50, 64).
// FLOW: DTOs, Domain, Repositories, Services, Controllers -> constants -> strict contract parity.

/** Machine-readable 3-part DOMAIN.ENTITY.REASON error codes (Rule 64). */
export const SUPERADMIN_BROADCASTS_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'BROADCAST.AUTH.UNAUTHENTICATED',
  NOT_FOUND: 'BROADCAST.RECORD.NOT_FOUND',
  TARGET_GYM_NOT_FOUND: 'BROADCAST.TARGET_GYM.NOT_FOUND',
  RECIPIENT_NOT_TARGETED: 'BROADCAST.RECIPIENT.NOT_TARGETED',
  INVALID_PAYLOAD: 'BROADCAST.PAYLOAD.INVALID',
  CONFLICT: 'BROADCAST.RECORD.CONFLICT',
} as const);

/** Durable transactional outbox event names (Rule 50). */
export const SUPERADMIN_BROADCASTS_EVENTS = Object.freeze({
  CREATED: 'SUPERADMIN.BROADCAST.CREATED',
  UPDATED: 'SUPERADMIN.BROADCAST.UPDATED',
  DELETED: 'SUPERADMIN.BROADCAST.DELETED',
  DELIVERY_REQUESTED: 'SUPERADMIN.BROADCAST.DELIVERY_REQUESTED',
} as const);

/** Lifecycle statuses accepted on create/update and returned on the FE wire contract. */
export const BROADCAST_WIRE_STATUSES = ['DRAFT', 'SCHEDULED', 'SENT'] as const;

/** Status query filters supported by GET /superadmin/broadcasts. */
export const BROADCAST_STATUS_FILTERS = ['ALL', 'DRAFT', 'SCHEDULED', 'SENT', 'FAILED'] as const;

/** DB delivery channels supported by plat_bcast_channel_enum. */
export const BROADCAST_CHANNEL_VALUES = ['EMAIL', 'SMS', 'WHATSAPP', 'IN_APP'] as const;

/** Audience presets matching both plat_bcast_audience_enum and FE BroadcastAudienceSchema. */
export const BROADCAST_AUDIENCE_VALUES = ['ALL_TENANTS', 'PRO_ONLY', 'SUSPENDED_ONLY'] as const;

/** Bounded query ceilings and idempotency metadata (Rule 94). */
export const SUPERADMIN_BROADCASTS_LIMITS = Object.freeze({
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_TENANTS_LIST: 200,
  MAX_TARGET_GYMS: 500,
  DEFAULT_CHANNEL: 'IN_APP' as const,
  DEFAULT_AUDIENCE: 'ALL_TENANTS' as const,
  IDEMPOTENCY_SCOPE: 'GLOBAL_SUPERADMIN',
  CREATE_ENDPOINT: 'POST /api/v1/superadmin/broadcasts',
  UPDATE_ENDPOINT: 'PATCH /api/v1/superadmin/broadcasts/:id',
  DELETE_ENDPOINT: 'DELETE /api/v1/superadmin/broadcasts/:id',
  DELIVER_ENDPOINT: 'POST /api/v1/superadmin/broadcasts/:id/deliveries/:recipientId',
} as const);
