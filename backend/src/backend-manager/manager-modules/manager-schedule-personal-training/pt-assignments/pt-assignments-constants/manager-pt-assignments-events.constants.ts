// RESPONSIBILITY: Local durable domain event constants for pt-assignments (Rules 49, 50).
// FLOW: manager-schedule-personal-training/pt-assignments -> EVENT_REGISTRY.MANAGER -> OutboxRelayService.

/** Canonical 3-part DOMAIN.ENTITY.ACTION events emitted by pt-assignments. */
export const MANAGER_PT_ASSIGNMENTS_EVENTS = {
  CREATED: 'PT.ASSIGNMENT.CREATED',
  SESSION_COMPLETED: 'PT.SESSION.COMPLETED',
} as const;

export type ManagerPtAssignmentsEventName =
  (typeof MANAGER_PT_ASSIGNMENTS_EVENTS)[keyof typeof MANAGER_PT_ASSIGNMENTS_EVENTS];
