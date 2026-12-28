// RESPONSIBILITY: Local durable domain event constants for staff-directory (Rules 49, 50).
// FLOW: Orchestrator -> EventsOutboxEntity -> global EVENT_REGISTRY.MANAGER.

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

/** Durable outbox events emitted strictly inside staff-directory UnitOfWork transactions. */
export const MANAGER_STAFF_DIRECTORY_EVENTS = {
  CREATED: EVENT_REGISTRY.MANAGER.STAFF_MEMBER_CREATED,
  UPDATED: EVENT_REGISTRY.MANAGER.STAFF_MEMBER_UPDATED,
  DELETED: EVENT_REGISTRY.MANAGER.STAFF_MEMBER_DELETED,
} as const;
