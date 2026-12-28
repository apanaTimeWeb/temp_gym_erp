// RESPONSIBILITY: Central constants for manager sales-overview (Rule 95 enums, limits, error codes, settled Rule 118 statuses).
// FLOW: Controllers/DTOs/Services/Repositories -> import immutable constants.

/** Canonical error codes using DOMAIN.ENTITY.REASON format (Rule 5). */
export const MANAGER_SALES_OVERVIEW_ERROR_CODES = {
  UNAUTHENTICATED: 'SALES.OVERVIEW.UNAUTHENTICATED',
  INVALID_DATE_RANGE: 'SALES.OVERVIEW.INVALID_DATE_RANGE',
  QUERY_FAILED: 'SALES.OVERVIEW.QUERY_FAILED',
} as const;

/** Safe pagination, query-length, and rolling series bounds. */
export const MANAGER_SALES_OVERVIEW_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_SEARCH_LEN: 100,
  DEFAULT_MONTHS_WINDOW: 6,
  MAX_MONTHS_WINDOW: 24,
  EXPIRING_SOON_DAYS: 7,
  DEFAULT_CURRENCY: 'INR',
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
} as const;

/** Settled payment statuses included in Rule 118 net revenue. */
export const SALES_SETTLED_PAYMENT_STATUSES = ['PAID', 'COMPLETED', 'SETTLED'] as const;

/** Settled refund statuses deducted from Rule 118 net revenue. */
export const SALES_SETTLED_REFUND_STATUSES = ['PROCESSED', 'DISBURSED'] as const;

/** Canonical retail store order status included in storeRevenue (Rule 118). */
export const SALES_SETTLED_STORE_ORDER_STATUS = 'PAID' as const;

/** Supported FE date-range presets matching manager_sales_overview_date_filter.constants.ts. */
export const SALES_RANGE_PRESETS = [
  'this_month',
  'last_month',
  'last_3_months',
  'last_6_months',
  'this_year',
  'custom',
] as const;
export type SalesRangePreset = (typeof SALES_RANGE_PRESETS)[number];

/** Canonical normalized membership filter tokens (accepts FE labels or slug IDs). */
export const SALES_MEMBERSHIP_FILTER_INPUTS = [
  'All',
  'Active',
  'Expiring Soon',
  'Expired',
  'all',
  'active',
  'expiring-soon',
  'expired',
] as const;
export type SalesMembershipFilterInput = (typeof SALES_MEMBERSHIP_FILTER_INPUTS)[number];

export type SalesMembershipFilterCanonical = 'ALL' | 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED';

/** Canonical active member status literal. */
export const SALES_ACTIVE_STATUS = 'ACTIVE' as const;

/** Default plan label when a member or subscription lacks a linked plan row. */
export const SALES_UNASSIGNED_PLAN_LABEL = 'Unassigned' as const;
