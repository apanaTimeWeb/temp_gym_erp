/**
 * Canonical module-owned URL configuration for superadmin_account_profile_overview.
 * Exports strictly [ROLE]_[SUBMODULE]_ROUTES and [ROLE]_[SUBMODULE]_API.
 * Sibling business features must never import either export; cross-submodule
 * navigation targets are passed purely as URL paths.
 */

export const SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_ROUTES = {
  MAIN: '/frontend_superadmin/superadmin_account/account_profile_overview',
  SECURITY: '/frontend_superadmin/superadmin_account/account_security',
} as const;

export const SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_API = {
  BASE: '/api/v1/superadmin/profile',
  EXPORT_DATA: '/api/v1/superadmin/export-data',
} as const;
