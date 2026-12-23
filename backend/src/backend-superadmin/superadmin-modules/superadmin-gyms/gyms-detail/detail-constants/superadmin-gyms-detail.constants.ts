// RESPONSIBILITY: Local constants, error codes, and health score weights for superadmin-gyms/gyms-detail (Rule 64).
// FLOW: Detail controller/service/domain/exceptions -> local gyms-detail constants (zero sibling imports).

/** Canonical tabs matching SuperadminGymDetailTabSchema 1:1. */
export const SUPERADMIN_GYM_DETAIL_TABS = [
  'Overview',
  'Subscription',
  'Billing',
  'Usage',
  'Health',
  'Activity',
  'Support',
] as const;

/** Local error codes following 3-part DOMAIN.ENTITY.REASON convention (Rule 64). */
export const SUPERADMIN_GYM_DETAIL_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'SUPERADMIN.GYM_DETAIL.UNAUTHENTICATED',
  NOT_FOUND: 'SUPERADMIN.GYM_DETAIL.NOT_FOUND',
} as const);

/** Transparent per-gym health score weights summing to 100 (documented in feature doc §18). */
export const GYM_DETAIL_HEALTH_WEIGHTS = Object.freeze({
  BASE_ACTIVE: 60,
  BASE_TRIAL: 45,
  BASE_OTHER: 15,
  PAYMENT_MAX: 20,
  PAYMENT_PENALTY_EACH: 10,
  TICKET_MAX: 20,
  TICKET_PENALTY_EACH: 5,
} as const);

/** Bounded activity log count returned on overview. */
export const GYM_DETAIL_LIMITS = Object.freeze({
  RECENT_ACTIVITY_LIMIT: 20,
} as const);
