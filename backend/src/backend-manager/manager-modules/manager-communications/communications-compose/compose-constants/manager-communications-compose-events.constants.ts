// RESPONSIBILITY: Declares local durable event name constants for communications-compose (Rule 50).
// FLOW: compose-events -> aggregated into core/event-registry.constants.ts -> events_outbox.

/** Canonical 3-part DOMAIN.ENTITY.ACTION event names emitted by manager communications-compose. */
export const MANAGER_COMM_COMPOSE_EVENTS = {
  CAMPAIGN_QUEUED: 'COMM.CAMPAIGN.QUEUED',
} as const;

export type ManagerCommComposeEventName =
  (typeof MANAGER_COMM_COMPOSE_EVENTS)[keyof typeof MANAGER_COMM_COMPOSE_EVENTS];
