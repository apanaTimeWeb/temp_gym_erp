// RESPONSIBILITY: Central constants for manager finance-payments-and-summary (Rules 95, 107, 109, 118).
// FLOW: DTOs, domain, repos, services, and controllers -> MANAGER_FINANCE_*.

/** Query bounds and chart window defaults. */
export const MANAGER_FINANCE_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 1000,
  EXPORT_MAX_ROWS: 1000,
  DEFAULTERS_MAX_ROWS: 50,
  MONTHLY_SERIES_WINDOW: 6,
  SEARCH_MAX: 120,
} as const;

/** Rule 118 authoritative settled payment statuses. */
export const FINANCE_SETTLED_PAYMENT_STATUSES = ['PAID', 'COMPLETED', 'SETTLED'] as const;

/** Rule 118 authoritative processed refund statuses deducted from revenue. */
export const FINANCE_SETTLED_REFUND_STATUSES = ['PROCESSED', 'DISBURSED'] as const;

/** FE wire payment method keys. */
export const FINANCE_FE_PAYMENT_METHODS = [
  'UPI',
  'Cash',
  'Card',
  'NetBanking',
  'Cheque',
  'Other',
] as const;

export type FinanceFePaymentMethod = (typeof FINANCE_FE_PAYMENT_METHODS)[number];

/** FE wire payment status filter keys. */
export const FINANCE_FE_PAYMENT_STATUSES = [
  'PAID',
  'PENDING',
  'DUE',
  'REFUNDED',
  'PARTIAL',
] as const;

export type FinanceFePaymentStatus = (typeof FINANCE_FE_PAYMENT_STATUSES)[number];

/** Supported range presets matching FE finance summary & payments views. */
export const FINANCE_RANGE_PRESETS = [
  'all',
  'this_month',
  'last_month',
  'last_3_months',
  'last_6_months',
  'this_year',
  'monthly',
  'yearly',
  'custom',
] as const;

export type FinanceRangePreset = (typeof FINANCE_RANGE_PRESETS)[number];

/** Canonical error codes following DOMAIN.ENTITY.REASON convention (Rule 11). */
export const MANAGER_FINANCE_ERROR_CODES = {
  UNAUTHENTICATED: 'FINANCE.AUTH.UNAUTHENTICATED',
  INVALID_DATE_RANGE: 'FINANCE.SUMMARY.INVALID_DATE_RANGE',
  PDF_EXPORT_UNAVAILABLE: 'FINANCE.EXPORT.PDF_UNAVAILABLE',
  COLLECTION_CONTRACT_CONFLICT: 'FINANCE.PAYMENT.COLLECTION_CONTRACT_CONFLICT',
  QUERY_FAILED: 'FINANCE.QUERY.FAILED',
} as const;

/** Safe public response messages. */
export const MANAGER_FINANCE_MESSAGES = {
  PAYMENTS_FETCHED: 'Payments fetched successfully.',
  MEMBER_PAYMENTS_FETCHED: 'Member payments fetched successfully.',
  SUMMARY_FETCHED: 'Finance summary fetched successfully.',
  EXPORT_PREPARED: 'Payments export prepared successfully.',
} as const;
