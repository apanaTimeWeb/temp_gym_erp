// RESPONSIBILITY: Centralizes cache config, sort allowlist, category/status filters, limits, error codes, and safe messages for finance-expenses (Rules 44, 70, 95, 106, 109, 118).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

/** Canonical expense category filter (Rule 95 SCREAMING_SNAKE_CASE). */
export enum ExpenseCategoryFilter {
  ALL = 'ALL',
  RENT = 'RENT',
  SALARIES = 'SALARIES',
  UTILITIES = 'UTILITIES',
  EQUIPMENT = 'EQUIPMENT',
  MARKETING = 'MARKETING',
  MAINTENANCE = 'MAINTENANCE',
  SUPPLIES = 'SUPPLIES',
  OTHER = 'OTHER',
}

/** Expense status filter including ALL sentinel (Rule 95 & Rule 118). */
export enum ExpenseStatusFilter {
  ALL = 'ALL',
  DRAFT = 'DRAFT',
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

/** Allowlisted sortable SQL columns for expenses queries (Rule 70 SQLi prevention). */
export const EXPENSE_SORT_COLUMN_MAP = {
  date: 'e."expense_date"',
  createdAt: 'e."created_at"',
  amount: 'e."amount_minor"',
  category: 'e."category"',
  status: 'e."status"',
  billNumber: 'e."bill_number"',
} as const;

export type ExpenseSortKey = keyof typeof EXPENSE_SORT_COLUMN_MAP;
export type ExpenseSortDirection = 'asc' | 'desc';

export const EXPENSES_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 8,
  MAX_LIMIT: 100,
  MAX_PAGE: 10_000,
  MAX_SEARCH_LENGTH: 120,
  DEFAULT_CURRENCY: 'INR',
  ALL_SENTINEL: 'ALL',
} as const;

export const EXPENSES_CACHE_CONFIG = {
  NAMESPACE: 'admin-finance-expenses',
  SUMMARY_NAMESPACE: 'admin_finance_summary',
  TTL_SECONDS: 45,
  VERSION_TTL_SECONDS: 86_400,
} as const;

export const EXPENSES_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;

export const EXPENSES_ERROR_CODES = {
  UNAUTHENTICATED: 'EXPENSES.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'EXPENSES.ID.INVALID',
  BRANCH_NOT_FOUND: 'EXPENSES.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'EXPENSES.QUERY.FAILED',
} as const;

export const EXPENSES_MESSAGES = {
  LIST_LOADED: 'Expenses loaded successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to view expenses.',
  ERR_INVALID_ID: 'Identifier must be a valid UUID.',
  ERR_BRANCH_NOT_FOUND: 'Branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load expenses at this time.',
} as const;
