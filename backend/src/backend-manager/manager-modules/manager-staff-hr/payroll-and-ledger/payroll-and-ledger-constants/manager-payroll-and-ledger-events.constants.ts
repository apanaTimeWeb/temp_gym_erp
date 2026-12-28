// RESPONSIBILITY: Local durable domain event constants for payroll-and-ledger (Rules 49, 50).
// FLOW: Orchestrator -> EventsOutboxEntity -> global EVENT_REGISTRY.MANAGER.

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

/** Durable outbox events emitted strictly inside payroll & ledger UnitOfWork transactions. */
export const MANAGER_PAYROLL_LEDGER_EVENTS = {
  PAYROLL_CREATED: EVENT_REGISTRY.MANAGER.PAYROLL_RECORD_CREATED,
  PAYROLL_GENERATED: EVENT_REGISTRY.MANAGER.PAYROLL_RECORD_GENERATED,
  PAYROLL_UPDATED: EVENT_REGISTRY.MANAGER.PAYROLL_RECORD_UPDATED,
  ADVANCE_GIVEN: EVENT_REGISTRY.MANAGER.STAFF_LEDGER_ADVANCE_GIVEN,
  DUE_PAID: EVENT_REGISTRY.MANAGER.STAFF_LEDGER_DUE_PAID,
} as const;
