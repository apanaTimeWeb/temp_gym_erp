// RESPONSIBILITY: Local constants, event names, and error codes for support-tickets-management (Rules 6, 50).
// FLOW: Domain/Services/Exceptions/Controllers -> SUPERADMIN_SUPPORT_TICKETS_*.

/** Outbox event names registered centrally in EVENT_REGISTRY.SUPERADMIN. */
export const SUPERADMIN_SUPPORT_EVENTS = Object.freeze({
  UPDATED: 'SUPERADMIN.SUPPORT_TICKET.UPDATED',
  REPLIED: 'SUPERADMIN.SUPPORT_TICKET.REPLIED',
  ASSIGNED: 'SUPERADMIN.SUPPORT_TICKET.ASSIGNED',
  CLOSED: 'SUPERADMIN.SUPPORT_TICKET.CLOSED',
} as const);

/** Structured 3-part domain error codes for support-tickets-management exceptions. */
export const SUPERADMIN_SUPPORT_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'SUPPORT_TICKETS.AUTH.REQUIRED',
  NOT_FOUND: 'SUPPORT_TICKETS.TICKET.NOT_FOUND',
  ASSIGNEE_NOT_FOUND: 'SUPPORT_TICKETS.ASSIGNEE.NOT_FOUND',
  INVALID_PAYLOAD: 'SUPPORT_TICKETS.TICKET.INVALID_PAYLOAD',
} as const);

/** Immutable audit entity type matching MASTER_DB table name. */
export const SUPPORT_TICKET_AUDIT_ENTITY_TYPE = 'platform_support_tickets';

/** Bounded query & validation limits. */
export const SUPPORT_TICKET_LIMITS = Object.freeze({
  MAX_PAGE_SIZE: 100,
  DEFAULT_PAGE_SIZE: 10,
  MAX_SEARCH_LENGTH: 120,
  MAX_SUBJECT_LENGTH: 200,
  MAX_DESCRIPTION_LENGTH: 5000,
  MAX_REPLY_LENGTH: 5000,
  MAX_ASSIGNEE_LENGTH: 254,
} as const);
