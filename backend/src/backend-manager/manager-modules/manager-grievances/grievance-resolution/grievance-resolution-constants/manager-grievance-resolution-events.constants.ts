// RESPONSIBILITY: Declares local durable event name constants for grievance-resolution (Rule 50).
// FLOW: grievance-resolution-events -> aggregated into core/event-registry.constants.ts -> events_outbox.

/** Canonical 3-part DOMAIN.ENTITY.ACTION event names emitted by manager grievance-resolution. */
export const MANAGER_GRIEVANCE_RESOLUTION_EVENTS = {
  CREATED: 'GRIEVANCES.TICKET.CREATED',
  UPDATED: 'GRIEVANCES.TICKET.UPDATED',
  RESOLVED: 'GRIEVANCES.TICKET.RESOLVED',
  DELETED: 'GRIEVANCES.TICKET.DELETED',
} as const;

export type ManagerGrievanceResolutionEventName =
  (typeof MANAGER_GRIEVANCE_RESOLUTION_EVENTS)[keyof typeof MANAGER_GRIEVANCE_RESOLUTION_EVENTS];
