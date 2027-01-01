// RESPONSIBILITY: Declares local durable event name constants for communications-automations (Rule 50).
// FLOW: automations-events -> aggregated into core/event-registry.constants.ts -> events_outbox.

/** Canonical 3-part DOMAIN.ENTITY.ACTION event names emitted by manager communications-automations. */
export const MANAGER_COMM_AUTOMATIONS_EVENTS = {
  CREATED: 'COMM.AUTOMATION.CREATED',
  UPDATED: 'COMM.AUTOMATION.UPDATED',
  DELETED: 'COMM.AUTOMATION.DELETED',
} as const;

export type ManagerCommAutomationsEventName =
  (typeof MANAGER_COMM_AUTOMATIONS_EVENTS)[keyof typeof MANAGER_COMM_AUTOMATIONS_EVENTS];
