// RESPONSIBILITY: Declares local durable domain event constants for inquiries-pipeline (Rules 0A.2 #7, 50).
// FLOW: Orchestrator -> events_outbox -> OutboxRelayService -> Redis Streams (aggregated in EVENT_REGISTRY.MANAGER).

/** Strictly 3-part SCREAMING_SNAKE_CASE event names emitted by inquiries-pipeline. */
export const MANAGER_INQUIRIES_PIPELINE_EVENTS = {
  CREATED: 'INQUIRIES.INQUIRY.CREATED',
  UPDATED: 'INQUIRIES.INQUIRY.UPDATED',
  DELETED: 'INQUIRIES.INQUIRY.DELETED',
  CONVERTED: 'INQUIRIES.INQUIRY.CONVERTED',
} as const;

export type ManagerInquiriesPipelineEventName =
  (typeof MANAGER_INQUIRIES_PIPELINE_EVENTS)[keyof typeof MANAGER_INQUIRIES_PIPELINE_EVENTS];
