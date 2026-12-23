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
  SUPERADMIN: {
    GYM_CREATED: 'SUPERADMIN.GYM.CREATED',
    GYM_UPDATED: 'SUPERADMIN.GYM.UPDATED',
    GYM_STATUS_CHANGED: 'SUPERADMIN.GYM.STATUS_CHANGED',
    GYM_PROVISION_TRANSITIONED: 'SUPERADMIN.GYM.PROVISION_TRANSITIONED',
    GYM_DELETED: 'SUPERADMIN.GYM.DELETED',
    TEAM_ALERT_PREFERENCES_UPDATED: 'SUPERADMIN.TEAM.ALERT_PREFERENCES_UPDATED',
  },
  EXPORT: {
    DATA_COMPLETED: 'EXPORT.DATA.COMPLETED',
  },
} as const;

/** Flattened union of all globally registered durable domain event names. */
export type RegisteredEventName =
  | (typeof EVENT_REGISTRY.AUTH)[keyof typeof EVENT_REGISTRY.AUTH]
  | (typeof EVENT_REGISTRY.PUBLIC)[keyof typeof EVENT_REGISTRY.PUBLIC]
  | (typeof EVENT_REGISTRY.SUPERADMIN)[keyof typeof EVENT_REGISTRY.SUPERADMIN]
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
