// RESPONSIBILITY: Centralizes cache config, bounds, error codes, and safe messages for reports-cross-domain-overview.
// FLOW: DTOs/Domain/Repo/Service/Controller -> shared module constants.

export const CROSS_DOMAIN_CACHE_CONFIG = {
  NAMESPACE: 'admin_reports_cross_domain_overview',
  TTL_SECONDS: 45,
} as const;

export const CROSS_DOMAIN_DEFAULTS = {
  DEFAULT_MONTHS: 6,
  MIN_MONTHS: 1,
  MAX_MONTHS: 12,
  TIMEZONE: 'Asia/Kolkata',
  CURRENCY: 'INR',
  ALL_BRANCHES_TOKEN: 'all',
  NO_PEAK_WINDOW: 'N/A',
} as const;

export const CROSS_DOMAIN_ERROR_CODES = {
  UNAUTHENTICATED: 'REPORTS_OVERVIEW.AUTH.UNAUTHENTICATED',
  BRANCH_NOT_FOUND: 'REPORTS_OVERVIEW.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'REPORTS_OVERVIEW.QUERY.FAILED',
} as const;

export const CROSS_DOMAIN_MESSAGES = {
  OVERVIEW_OK: 'Cross-domain executive overview fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access cross-domain reports overview.',
  ERR_BRANCH_NOT_FOUND: 'Selected branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load cross-domain overview at this time.',
} as const;
