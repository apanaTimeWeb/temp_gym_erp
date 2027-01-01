// RESPONSIBILITY: Declares local durable event name constants for support-tickets (Rule 50).
// FLOW: support-tickets-events -> aggregated into core/event-registry.constants.ts -> events_outbox.

/** Canonical 3-part DOMAIN.ENTITY.ACTION event names emitted by manager support-tickets. */
export const MANAGER_SUPPORT_TICKETS_EVENTS = {
  CREATED: 'SUPPORT.TICKET.CREATED',
  REPLIED: 'SUPPORT.TICKET.REPLIED',
  UPDATED: 'SUPPORT.TICKET.UPDATED',
  DELETED: 'SUPPORT.TICKET.DELETED',
} as const;

export type ManagerSupportTicketsEventName =
  (typeof MANAGER_SUPPORT_TICKETS_EVENTS)[keyof typeof MANAGER_SUPPORT_TICKETS_EVENTS];
