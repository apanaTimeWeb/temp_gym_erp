// RESPONSIBILITY: Local constants and error codes for superadmin-gyms/gyms-detail (Rule 64).
// FLOW: Detail controller/service/exceptions -> local gyms-detail constants (zero sibling imports).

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
export const SUPERADMIN_GYM_DETAIL_ERROR_CODES = {
  NOT_FOUND: 'SUPERADMIN.GYM_DETAIL.NOT_FOUND',
} as const;
