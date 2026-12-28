// RESPONSIBILITY: Central constants for manager expense-register-and-reporting (Rules 50, 95, 107, 109, 118).
// FLOW: DTOs, domain, services, repositories, and controllers -> MANAGER_EXPENSE_*.

/** Field bounds aligned with TENANT_DB.expenses migrations 1766479020000 + 1766481480000. */
export const MANAGER_EXPENSE_BOUNDS = {
  TITLE_MIN: 2,
  TITLE_MAX: 160,
  CATEGORY_MIN: 2,
  CATEGORY_MAX: 64,
  REFERENCE_MAX: 80,
  VENDOR_MAX: 160,
  RECEIPT_URL_MAX: 500,
  NOTES_MAX: 500,
  SEARCH_MAX: 120,
  AMOUNT_MIN_MINOR: 1,
  AMOUNT_MAX_MINOR: 1_000_000_000,
  TAX_MIN_MINOR: 0,
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 1000,
  DEFAULT_CURRENCY: 'INR',
} as const;

/** Durable domain event names registered in EVENT_REGISTRY.MANAGER (Rule 50). */
export const MANAGER_EXPENSE_EVENTS = {
  CREATED: 'EXPENSES.EXPENSE.CREATED',
  UPDATED: 'EXPENSES.EXPENSE.UPDATED',
  DELETED: 'EXPENSES.EXPENSE.DELETED',
} as const;

/** Error codes following DOMAIN.ENTITY.REASON convention (Rule 11). */
export const MANAGER_EXPENSE_ERROR_CODES = {
  UNAUTHENTICATED: 'EXPENSES.AUTH.UNAUTHENTICATED',
  NOT_FOUND: 'EXPENSES.EXPENSE.NOT_FOUND',
  DUPLICATE_REFERENCE: 'EXPENSES.EXPENSE.DUPLICATE_REFERENCE',
  INVALID_DATE_RANGE: 'EXPENSES.EXPENSE.INVALID_DATE_RANGE',
  INVALID_PAYMENT_MODE: 'EXPENSES.EXPENSE.INVALID_PAYMENT_MODE',
  INVALID_RECEIPT_URL: 'EXPENSES.EXPENSE.INVALID_RECEIPT_URL',
  EMPTY_UPDATE: 'EXPENSES.EXPENSE.EMPTY_UPDATE',
  CONSTRAINT_VIOLATION: 'EXPENSES.EXPENSE.VALIDATION_FAILED',
  QUERY_FAILED: 'EXPENSES.QUERY.FAILED',
} as const;

/** Safe public response messages (EN default; paired with locale bundles). */
export const MANAGER_EXPENSE_MESSAGES = {
  LIST_FETCHED: 'Expenses fetched successfully.',
  ONE_FETCHED: 'Expense fetched successfully.',
  STATS_FETCHED: 'Expense stats fetched successfully.',
  CREATED: 'Expense created successfully.',
  UPDATED: 'Expense updated successfully.',
  DELETED: 'Expense deleted successfully.',
} as const;

/** Allowlisted sort column mapping preventing SQL injection (Rule 21). */
export const MANAGER_EXPENSE_SORT_COLUMNS: Record<string, string> = {
  date: 'e."expense_date"',
  amount: 'e."amount_minor"',
  title: 'e."title"',
  category: 'e."category"',
  status: 'e."status"',
  createdAt: 'e."created_at"',
};

/** Date range presets matching FE expense register URL filters. */
export const MANAGER_EXPENSE_RANGES = [
  'all',
  'this_month',
  'last_month',
  'last_3_months',
  'this_year',
  'custom',
] as const;

export type ManagerExpenseRangePreset = (typeof MANAGER_EXPENSE_RANGES)[number];

/** FE wire payment mode values (NetBanking maps to DB ONLINE_GATEWAY; Other rejected honestly). */
export const MANAGER_EXPENSE_FE_PAYMENT_MODES = [
  'Cash',
  'UPI',
  'Card',
  'NetBanking',
  'Cheque',
  'Bank Transfer',
  'Other',
] as const;

export type ManagerExpenseFePaymentMode = (typeof MANAGER_EXPENSE_FE_PAYMENT_MODES)[number];

/** Canonical endpoint template identifiers stored in durable idempotency_keys. */
export const MANAGER_EXPENSE_ENDPOINTS = {
  CREATE: 'POST /api/v1/manager/expenses',
  UPDATE: 'PATCH /api/v1/manager/expenses/:id',
  DELETE: 'DELETE /api/v1/manager/expenses/:id',
} as const;
