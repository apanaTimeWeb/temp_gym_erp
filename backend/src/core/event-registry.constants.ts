// RESPONSIBILITY: Single global host event-registry aggregator enforcing 3-part DOMAIN.ENTITY.ACTION names (Rule 50).
// FLOW: Sub-module local event constants -> EVENT_REGISTRY -> OutboxRelayService / Redis Streams / Consumers.

/**
 * Authoritative host-level registry of durable domain events.
 * AI Notes: Never create secondary global event registry files (Rule 50).
 * Autonomous sub-modules define local event constants inside {cap}-constants/ and declare them in required-core-contracts.json;
 * the host aggregates and validates them here.
 */
export const EVENT_REGISTRY = {
  AUTH: {
    SESSION_CREATED: 'AUTH.SESSION.CREATED',
    SESSION_REFRESHED: 'AUTH.SESSION.REFRESHED',
    SESSION_REVOKED: 'AUTH.SESSION.REVOKED',
    REFRESH_REUSE_DETECTED: 'AUTH.REFRESH.REUSE_DETECTED',
    ACCOUNT_LOCKED: 'AUTH.ACCOUNT.LOCKED',
    GHOST_SESSION_RESTORED: 'AUTH.GHOST_SESSION.RESTORED',
  },
  PUBLIC: {
    BOOKING_SUBMITTED: 'PUBLIC.BOOKING.SUBMITTED',
    CONTACT_SUBMITTED: 'PUBLIC.CONTACT.SUBMITTED',
  },
  EXPORT: {
    DATA_COMPLETED: 'EXPORT.DATA.COMPLETED',
  },
} as const;

/** Flattened union of all globally registered durable domain event names. */
export type RegisteredEventName =
  | (typeof EVENT_REGISTRY.AUTH)[keyof typeof EVENT_REGISTRY.AUTH]
  | (typeof EVENT_REGISTRY.PUBLIC)[keyof typeof EVENT_REGISTRY.PUBLIC]
  | (typeof EVENT_REGISTRY.EXPORT)[keyof typeof EVENT_REGISTRY.EXPORT];

/** Strict 3-part SCREAMING_SNAKE_CASE event-name validation regex (Rule 50). */
export const EVENT_NAME_PATTERN = /^[A-Z0-9_]+\.[A-Z0-9_]+\.[A-Z0-9_]+$/;

/**
 * Validates that a runtime event name satisfies the 3-part DOMAIN.ENTITY.ACTION contract (Rule 50).
 *
 * @param eventName - Event name string to inspect.
 * @returns True strictly when eventName matches DOMAIN.ENTITY.ACTION in SCREAMING_SNAKE_CASE.
 */
export function isValidEventName(eventName: string): boolean {
  return EVENT_NAME_PATTERN.test(eventName);
}
