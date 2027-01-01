// RESPONSIBILITY: Defines the mandatory 8-field durable domain event envelope contract (Rule 8 Edge Case A.1 & Rule 50).
// FLOW: Sub-module Orchestrator -> events_outbox row -> OutboxRelayService -> Redis Streams -> Idempotent Consumers.

/**
 * Minimal tenant scope attached to every durable domain event envelope.
 */
export interface DomainEventTenantScope {
  gymId?: string;
  branchId?: string;
}

/**
 * Canonical 8-field durable domain event envelope mandated by Rule 8 Edge Case A.1.
 *
 * @typeParam TPayload - Versioned JSON payload shape specific to the event.
 */
export interface DomainEventEnvelope<
  TPayload extends Record<string, unknown> = Record<string, unknown>,
> {
  /** Unique UUIDv4 event identifier for consumer-side idempotent deduplication. */
  eventId: string;
  /** Standardized 3-part SCREAMING_SNAKE_CASE event name (DOMAIN.ENTITY.ACTION, Rule 50). */
  eventName: string;
  /** Monotonically increasing payload schema version (starts at 1). */
  eventVersion: number;
  /** Originating tenant scope (gymId / branchId where applicable). */
  tenantScope: DomainEventTenantScope;
  /** Primary aggregate root entity identifier. */
  aggregateId: string;
  /** ISO-8601 UTC timestamp of when the domain mutation occurred (Rule 71). */
  occurredAt: string;
  /** Request correlation/trace UUID matching originating HTTP request or job (Rule 14). */
  correlationId: string;
  /** Versioned event payload containing zero raw secrets or unmasked credentials. */
  payload: TPayload;
}
