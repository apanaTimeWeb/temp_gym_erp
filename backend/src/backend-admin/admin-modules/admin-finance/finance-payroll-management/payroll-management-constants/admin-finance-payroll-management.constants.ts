// RESPONSIBILITY: Centralizes cache config, events, sort allowlist, limits, error codes, and safe messages for finance-payroll-management (Rules 44, 50, 70, 95, 106, 109, 118).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

export const PAYROLL_AUDIT_ENTITY = 'PAYROLL';

export const PAYROLL_EVENTS = {
  CREATED: EVENT_REGISTRY.ADMIN.PAYROLL_RECORD_CREATED,
  UPDATED: EVENT_REGISTRY.ADMIN.PAYROLL_RECORD_UPDATED,
  PAID: EVENT_REGISTRY.ADMIN.PAYROLL_RECORD_PAID,
  REVERSED: EVENT_REGISTRY.ADMIN.PAYROLL_RECORD_REVERSED,
} as const;

export enum PayrollStatusFilter {
  ALL = 'ALL',
  PENDING = 'PENDING',
  PARTIAL = 'PARTIAL',
  PAID = 'PAID',
}

/** Allowlisted sortable SQL columns for payrolls queries (Rule 70 SQLi prevention). */
export const PAYROLL_SORT_COLUMN_MAP = {
  staffName: 's."full_name"',
  month: 'pr."period_month"',
  amount: 'pr."total_minor"',
  paidAmount: 'pr."paid_minor"',
  pendingAmount: 'pr."pending_minor"',
  status: 'pr."status"',
  paidAt: 'pr."paid_at"',
} as const;

export type PayrollSortKey = keyof typeof PAYROLL_SORT_COLUMN_MAP;
export type PayrollSortDirection = 'asc' | 'desc';

export const PAYROLL_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_PAGE: 10_000,
  MAX_SEARCH_LENGTH: 120,
  MAX_NOTES_LENGTH: 300,
  DEFAULT_CURRENCY: 'INR',
  ALL_SENTINEL: 'ALL',
} as const;

export const PAYROLL_CACHE_CONFIG = {
  NAMESPACE: 'admin-finance-payroll',
  TTL_SECONDS: 45,
} as const;

export const PAYROLL_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  PERIOD_MONTH: /^(?!0000)\d{4}-(?:0[1-9]|1[0-2])$/,
  ISO_CURRENCY: /^[A-Z]{3}$/,
} as const;

export const PAYROLL_ERROR_CODES = {
  UNAUTHENTICATED: 'PAYROLL.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'PAYROLL.ID.INVALID',
  INVALID_MONTH: 'PAYROLL.MONTH.INVALID',
  INVALID_CURRENCY: 'PAYROLL.CURRENCY.INVALID',
  INVALID_AMOUNT: 'PAYROLL.AMOUNT.INVALID',
  EMPTY_UPDATE: 'PAYROLL.PAYLOAD.EMPTY_UPDATE',
  STAFF_MISMATCH: 'PAYROLL.STAFF.IMMUTABLE',
  REVERSAL_REQUIRED: 'PAYROLL.PAYMENT.REVERSAL_REQUIRED',
  INVALID_REVERSAL: 'PAYROLL.REVERSAL.INVALID',
  STAFF_NOT_FOUND: 'PAYROLL.STAFF.NOT_FOUND',
  BRANCH_NOT_FOUND: 'PAYROLL.BRANCH.NOT_FOUND',
  RECORD_NOT_FOUND: 'PAYROLL.RECORD.NOT_FOUND',
  DUPLICATE_RUN: 'PAYROLL.RUN.DUPLICATE',
  QUERY_FAILED: 'PAYROLL.QUERY.FAILED',
  MUTATION_FAILED: 'PAYROLL.MUTATION.FAILED',
} as const;

export const PAYROLL_MESSAGES = {
  LIST_LOADED: 'Payrolls loaded successfully.',
  CREATED: 'Payroll created successfully.',
  UPDATED: 'Payroll updated successfully.',
  REVERSED: 'Payroll payment reversed successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to manage payrolls.',
  ERR_INVALID_ID: 'Identifier must be a valid UUID.',
  ERR_INVALID_MONTH: 'Month must follow YYYY-MM format.',
  ERR_INVALID_CURRENCY: 'Currency must be an uppercase 3-letter ISO-4217 code.',
  ERR_INVALID_AMOUNT: 'Paid amount cannot exceed total payroll amount.',
  ERR_EMPTY_UPDATE: 'At least one field must be provided to update a payroll record.',
  ERR_STAFF_MISMATCH: 'Staff member on an existing payroll cannot be changed.',
  ERR_REVERSAL_REQUIRED: 'Paid amount cannot be decreased directly; post a compensating reversal.',
  ERR_INVALID_REVERSAL: 'Reversal amount must be greater than zero and cannot exceed the paid amount.',
  ERR_STAFF_NOT_FOUND: 'Active staff member was not found for this gym.',
  ERR_BRANCH_NOT_FOUND: 'Branch was not found for this gym.',
  ERR_RECORD_NOT_FOUND: 'Payroll record was not found for this gym.',
  ERR_DUPLICATE_RUN: 'A payroll run already exists for this staff member and month.',
  ERR_QUERY_FAILED: 'Unable to load payrolls at this time.',
  ERR_MUTATION_FAILED: 'Unable to save payroll at this time.',
} as const;
