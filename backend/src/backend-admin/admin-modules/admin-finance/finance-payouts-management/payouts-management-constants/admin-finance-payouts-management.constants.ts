// RESPONSIBILITY: Centralizes cache config, sort allowlists, status filters, limits, error codes, and safe messages for finance-payouts-management (Rules 44, 70, 95, 106, 109, 118).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

/** Payout status filter including ALL sentinel (Rule 95 SCREAMING_SNAKE_CASE). */
export enum PayoutStatusFilter {
  ALL = 'ALL',
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  PAID = 'PAID',
  FAILED = 'FAILED',
}

/** Allowlisted SQL sort columns for payouts table queries (Rule 70 SQLi prevention). */
export const PAYOUT_SORT_COLUMN_MAP = {
  gymName: 'b."name"',
  month: 'p."period_month"',
  grossRevenue: 'p."gross_revenue_minor"',
  staffPayroll: 'p."staff_payroll_minor"',
  operationalExpenses: 'p."operational_expenses_minor"',
  platformFee: 'p."platform_fee_minor"',
  netProfit: 'p."net_profit_minor"',
  payoutStatus: 'p."status"',
} as const;

export type PayoutSortKey = keyof typeof PAYOUT_SORT_COLUMN_MAP;
export type PayoutSortDirection = 'asc' | 'desc';

/** Allowlisted in-memory sort keys for computed P&L entries. */
export const PNL_SORT_KEYS = [
  'gymName',
  'month',
  'revenue',
  'cogs',
  'grossProfit',
  'staffCost',
  'rentUtilities',
  'marketing',
  'miscExpenses',
  'ebitda',
  'tax',
  'netProfit',
] as const;

export type PnlSortKey = (typeof PNL_SORT_KEYS)[number];

export const PAYOUTS_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_PAGE: 10_000,
  DEFAULT_CURRENCY: 'INR',
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
  ALL_SENTINEL: 'ALL',
} as const;

export const PAYOUTS_CACHE_CONFIG = {
  NAMESPACE: 'admin-finance-payouts',
  TTL_SECONDS: 45,
  VERSION_TTL_SECONDS: 86_400,
} as const;

export const PAYOUTS_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  PERIOD_MONTH: /^(?!0000)\d{4}-(?:0[1-9]|1[0-2])$/,
} as const;

export const PAYOUTS_ERROR_CODES = {
  UNAUTHENTICATED: 'PAYOUTS.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'PAYOUTS.ID.INVALID',
  INVALID_MONTH: 'PAYOUTS.MONTH.INVALID',
  BRANCH_NOT_FOUND: 'PAYOUTS.BRANCH.NOT_FOUND',
  RECORD_NOT_FOUND: 'PAYOUTS.RECORD.NOT_FOUND',
  QUERY_FAILED: 'PAYOUTS.QUERY.FAILED',
} as const;

export const PAYOUTS_MESSAGES = {
  LIST_LOADED: 'Payouts loaded successfully.',
  DETAIL_LOADED: 'Payout details loaded successfully.',
  PNL_LOADED: 'Profit and loss statement loaded successfully.',
  KPIS_LOADED: 'Payout KPIs loaded successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to view payouts.',
  ERR_INVALID_ID: 'Identifier must be a valid UUID.',
  ERR_INVALID_MONTH: 'Month must follow YYYY-MM format.',
  ERR_BRANCH_NOT_FOUND: 'Branch was not found for this gym.',
  ERR_RECORD_NOT_FOUND: 'Payout record was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load payout data at this time.',
} as const;
