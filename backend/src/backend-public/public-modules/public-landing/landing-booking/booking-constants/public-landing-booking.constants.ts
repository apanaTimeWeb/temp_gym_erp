// RESPONSIBILITY: Defines local constants, enums, and event names for public-landing/landing-booking (Rules 5, 0A.2 #7, 95).
// FLOW: DTOs, Entities, Services, and Exceptions -> local booking constants -> zero sibling imports.

/**
 * Canonical DB enum values for public booking requests (Rule 95 — SCREAMING_SNAKE_CASE).
 * Wire contract accepts lowercase 'trial' | 'membership' | 'class' (PublicLandingBookingFormConstants).
 */
export enum PublicBookingType {
  TRIAL = 'TRIAL',
  MEMBERSHIP = 'MEMBERSHIP',
  CLASS = 'CLASS',
}

/** Allowed lowercase wire values matching frontend LANDING_BOOKING_TYPE_VALUES 1:1. */
export const PUBLIC_BOOKING_WIRE_TYPES = ['trial', 'membership', 'class'] as const;

/** Union of frontend wire booking type literals. */
export type PublicBookingWireType = (typeof PUBLIC_BOOKING_WIRE_TYPES)[number];

/** Lifecycle status for public landing booking intake records (Rule 95). */
export enum PublicBookingStatus {
  NEW = 'NEW',
  CONTACTED = 'CONTACTED',
  CONVERTED = 'CONVERTED',
  CLOSED = 'CLOSED',
}

/** Local event name constants aggregated into src/core/event-registry.constants.ts (Rule 0A.2 #7). */
export const PUBLIC_LANDING_BOOKING_EVENTS = {
  SUBMITTED: 'PUBLIC.BOOKING.SUBMITTED',
} as const;

/** Local error code constants matching DOMAIN.ENTITY.REASON (Rule 64). */
export const PUBLIC_LANDING_BOOKING_ERROR_CODES = {
  NOT_FOUND: 'PUBLIC.BOOKING.NOT_FOUND',
  INVALID_DATE: 'PUBLIC.BOOKING.INVALID_DATE',
  INVALID_NAME: 'PUBLIC.BOOKING.INVALID_NAME',
  IDEMPOTENCY_CONFLICT: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH',
} as const;

/** Translation keys backed by booking-locales/{en,hi} (Rule 107). */
export const PUBLIC_LANDING_BOOKING_I18N_KEYS = {
  NOT_FOUND: 'errors.landing_booking.notFound',
  INVALID_DATE: 'errors.landing_booking.invalidDate',
  INVALID_NAME: 'errors.landing_booking.invalidName',
  CREATED: 'messages.landing_booking.created',
} as const;
