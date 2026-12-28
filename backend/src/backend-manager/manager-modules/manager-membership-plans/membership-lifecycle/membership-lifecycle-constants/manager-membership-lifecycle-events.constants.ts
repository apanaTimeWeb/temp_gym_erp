// RESPONSIBILITY: Declares local durable event name constants for membership-lifecycle (Rule 50).
// FLOW: membership-lifecycle-events -> aggregated into core/event-registry.constants.ts -> events_outbox.

/** Canonical 3-part DOMAIN.ENTITY.ACTION event names emitted by manager membership-lifecycle. */
export const MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS = {
  PLAN_CREATED: 'MEMBERSHIP.PLAN.CREATED',
  PLAN_UPDATED: 'MEMBERSHIP.PLAN.UPDATED',
  PLAN_DELETED: 'MEMBERSHIP.PLAN.DELETED',
  CHANGE_REQUEST_CREATED: 'MEMBERSHIP.CHANGE_REQUEST.CREATED',
  SUBSCRIPTION_ACTIVATED: 'MEMBERSHIP.SUBSCRIPTION.ACTIVATED',
  SUBSCRIPTION_RENEWED: 'MEMBERSHIP.SUBSCRIPTION.RENEWED',
  SUBSCRIPTION_FROZEN: 'MEMBERSHIP.SUBSCRIPTION.FROZEN',
} as const;

export type ManagerMembershipLifecycleEventName =
  (typeof MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS)[keyof typeof MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS];
