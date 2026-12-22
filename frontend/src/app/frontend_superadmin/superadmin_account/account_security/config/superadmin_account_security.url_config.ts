/**
 * Canonical module-owned URL configuration for superadmin_account_security.
 * Exports strictly SUPERADMIN_ACCOUNT_SECURITY_ROUTES and SUPERADMIN_ACCOUNT_SECURITY_API.
 * Sibling business features must never import either export.
 */

export const SUPERADMIN_ACCOUNT_SECURITY_ROUTES = {
  MAIN: '/frontend_superadmin/superadmin_account/account_security',
  PROFILE_OVERVIEW: '/frontend_superadmin/superadmin_account/account_profile_overview',
} as const;

export const SUPERADMIN_ACCOUNT_SECURITY_API = {
  /** GET only: reads current 2FA status for the authenticated Superadmin account */
  BASE: '/superadmin/profile',
  PASSWORD: '/superadmin/profile/password',
  TWO_FACTOR: '/superadmin/profile/2fa',
} as const;
