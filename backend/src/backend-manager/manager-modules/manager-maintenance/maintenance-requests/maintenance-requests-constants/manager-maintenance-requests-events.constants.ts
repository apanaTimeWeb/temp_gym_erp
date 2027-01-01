// RESPONSIBILITY: Declares local durable event name constants for maintenance-requests (Rule 50).
// FLOW: maintenance-requests-events -> aggregated into core/event-registry.constants.ts -> events_outbox.

/** Canonical 3-part DOMAIN.ENTITY.ACTION event names emitted by manager maintenance-requests. */
export const MANAGER_MAINTENANCE_REQUESTS_EVENTS = {
  CREATED: 'MAINTENANCE.TICKET.CREATED',
  UPDATED: 'MAINTENANCE.TICKET.UPDATED',
  RESOLVED: 'MAINTENANCE.TICKET.RESOLVED',
  DELETED: 'MAINTENANCE.TICKET.DELETED',
} as const;

export type ManagerMaintenanceRequestsEventName =
  (typeof MANAGER_MAINTENANCE_REQUESTS_EVENTS)[keyof typeof MANAGER_MAINTENANCE_REQUESTS_EVENTS];
