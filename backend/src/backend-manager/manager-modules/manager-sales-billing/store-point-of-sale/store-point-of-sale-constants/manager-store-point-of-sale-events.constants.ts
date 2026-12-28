// RESPONSIBILITY: Local durable domain event constants for store-point-of-sale (Rules 49, 50).
// FLOW: Orchestrator -> EventsOutboxEntity -> global EVENT_REGISTRY.MANAGER.STORE_ORDER_CREATED.

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

/** Durable outbox events emitted strictly inside the POS checkout DB transaction. */
export const MANAGER_STORE_POS_EVENTS = {
  ORDER_CREATED: EVENT_REGISTRY.MANAGER.STORE_ORDER_CREATED,
} as const;
