// RESPONSIBILITY: Centralizes cache config, sort allowlist, status/method filters, error codes, and safe messages for finance-payments (Rules 44, 70, 95, 106, 109, 118).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

/** Payment method filter including ALL sentinel (Rule 95 SCREAMING_SNAKE_CASE). */
export enum PaymentMethodFilter {
  ALL = 'ALL',
  CASH = 'CASH',
  UPI = 'UPI',
  CARD = 'CARD',
  BANK_TRANSFER = 'BANK_TRANSFER',
  CHEQUE = 'CHEQUE',
  ONLINE_GATEWAY = 'ONLINE_GATEWAY',
}

/** Payment status filter including ALL & DUE (`PENDING | PARTIAL`) sentinel. */
export enum PaymentStatusFilter {
  ALL = 'ALL',
  DUE = 'DUE',
  PENDING = 'PENDING',
  PAID = 'PAID',
  COMPLETED = 'COMPLETED',
  SETTLED = 'SETTLED',
  PARTIAL = 'PARTIAL',
  FAILED = 'FAILED',
  REVERSED = 'REVERSED',
  REFUNDED = 'REFUNDED',
}

/** Allowlisted sortable columns for payments SQL queries (Rule 70 SQLi prevention). */
export const PAYMENT_SORT_COLUMN_MAP = {
  paidAt: 'p."paid_at"',
  createdAt: 'p."created_at"',
  amount: 'p."amount_minor"',
  method: 'p."method"',
  status: 'p."status"',
  invoiceNo: 'p."invoice_number"',
} as const;

export type PaymentSortKey = keyof typeof PAYMENT_SORT_COLUMN_MAP;
export type PaymentSortDirection = 'asc' | 'desc';

export const PAYMENTS_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_PAGE: 10_000,
  MAX_SEARCH_LENGTH: 120,
  DEFAULT_CURRENCY: 'INR',
  ALL_SENTINEL: 'ALL',
} as const;

export const PAYMENTS_CACHE_CONFIG = {
  NAMESPACE: 'admin-finance-payments',
  SUMMARY_NAMESPACE: 'admin_finance_summary',
  TTL_SECONDS: 45,
  VERSION_TTL_SECONDS: 86_400,
} as const;

export const PAYMENTS_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;

export const PAYMENTS_ERROR_CODES = {
  UNAUTHENTICATED: 'PAYMENTS.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'PAYMENTS.ID.INVALID',
  MEMBER_NOT_FOUND: 'PAYMENTS.MEMBER.NOT_FOUND',
  BRANCH_NOT_FOUND: 'PAYMENTS.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'PAYMENTS.QUERY.FAILED',
} as const;

export const PAYMENTS_MESSAGES = {
  LIST_LOADED: 'Payments loaded successfully.',
  MEMBER_PAYMENTS_LOADED: 'Member payments loaded successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to view payments.',
  ERR_INVALID_ID: 'Identifier must be a valid UUID.',
  ERR_MEMBER_NOT_FOUND: 'Member was not found for this gym.',
  ERR_BRANCH_NOT_FOUND: 'Branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load payments at this time.',
} as const;
