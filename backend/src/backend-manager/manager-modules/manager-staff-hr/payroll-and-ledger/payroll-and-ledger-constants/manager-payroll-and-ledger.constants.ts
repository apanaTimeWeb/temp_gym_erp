// RESPONSIBILITY: Immutable constants, status/mode enums, ledger account codes, and error codes (Rules 5, 95, 107, 119).
// FLOW: Controllers/DTOs/Domain/Services/Repositories -> import module-local constants.

export const PAYROLL_STATUS_VALUES = ['PENDING', 'PARTIAL', 'PAID'] as const;
export type PayrollStatusCode = (typeof PAYROLL_STATUS_VALUES)[number];

export const PAYROLL_PAYMENT_MODES = ['CASH', 'BANK_TRANSFER', 'UPI', 'CHEQUE', 'ONLINE_GATEWAY'] as const;
export type PayrollPaymentModeCode = (typeof PAYROLL_PAYMENT_MODES)[number];

/** Canonical system Chart of Accounts codes matching admin-finance-staff-ledger-management seed (Rule 119). */
export const PAYROLL_LEDGER_ACCOUNTS = {
  CASH_BANK: { code: 'CASH_BANK', name: 'Cash and Bank Clearing', type: 'ASSET' },
  STAFF_PAYABLE: { code: 'STAFF_PAYABLE', name: 'Staff Salaries Payable', type: 'LIABILITY' },
  STAFF_ADVANCE: { code: 'STAFF_ADVANCE', name: 'Staff Salary Advances', type: 'ASSET' },
  SALARY_EXPENSE: { code: 'SALARY_EXPENSE', name: 'Staff Salary Expense', type: 'EXPENSE' },
} as const;

/** Canonical double-entry entry_type labels stored in immutable TENANT_DB.ledger_entries. */
export const LEDGER_ENTRY_TYPES = {
  SALARY_GENERATED: 'SALARY_GENERATED',
  SALARY_PAID: 'SALARY_PAID',
  ADVANCE_GIVEN: 'ADVANCE_GIVEN',
  DUE_PAID: 'DUE_PAID',
} as const;

/** Stable error codes in DOMAIN.ENTITY.REASON format (Rule 5). */
export const PAYROLL_LEDGER_ERROR_CODES = {
  UNAUTHENTICATED: 'PAYROLL.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'PAYROLL.RECORD.INVALID_ID',
  INVALID_MONTH: 'PAYROLL.PERIOD.INVALID_MONTH',
  INVALID_STATUS: 'PAYROLL.RECORD.INVALID_STATUS',
  INVALID_PAYMENT_MODE: 'PAYROLL.PAYMENT.INVALID_MODE',
  INVALID_AMOUNT: 'PAYROLL.AMOUNT.INVALID',
  AMOUNT_EXCEEDS_DUE: 'PAYROLL.DUE.AMOUNT_EXCEEDS_OUTSTANDING',
  STAFF_NOT_FOUND: 'PAYROLL.STAFF.NOT_FOUND',
  PAYROLL_NOT_FOUND: 'PAYROLL.RECORD.NOT_FOUND',
  DUPLICATE_PAYROLL: 'PAYROLL.RECORD.ALREADY_EXISTS',
  OPERATION_FAILED: 'PAYROLL.OPERATION.FAILED',
} as const;

/** Pagination, length, and integer bounds. */
export const PAYROLL_LEDGER_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_SEARCH_LEN: 100,
  MAX_NOTES_LEN: 300,
  MAX_LEDGER_ROWS: 500,
  DEFAULT_CURRENCY: 'INR',
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
} as const;

export const PAYROLL_LEDGER_MESSAGES = {
  PAYROLLS_FETCHED: 'Payrolls fetched.',
  PAYROLL_FETCHED: 'Payroll fetched.',
  PAYROLL_CREATED: 'Payroll created.',
  PAYROLL_GENERATED: 'Payrolls generated.',
  PAYROLL_UPDATED: 'Payroll updated.',
  SUMMARY_FETCHED: 'HR summary fetched.',
  LEDGER_FETCHED: 'Staff ledger fetched.',
  ADVANCE_RECORDED: 'Salary advance recorded.',
  DUE_PAID: 'Due payment recorded.',
} as const;

export const PAYROLL_LEDGER_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  MONTH: /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/,
} as const;

export const ZERO_DEDUCTIONS = { tds: 0, pf: 0, esi: 0, other: 0 } as const;
