// RESPONSIBILITY: Centralizes cache config, event name, limits, error codes, and safe messages for finance-salary-advance-management (Rules 44, 50, 95, 106, 109, 118).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

export const SALARY_ADVANCE_AUDIT_ENTITY = 'SALARY_ADVANCE';

export const SALARY_ADVANCE_EVENTS = {
  CREATED: EVENT_REGISTRY.ADMIN.FINANCE_ADVANCE_CREATED,
  APPROVED: EVENT_REGISTRY.ADMIN.FINANCE_ADVANCE_APPROVED,
  REJECTED: EVENT_REGISTRY.ADMIN.FINANCE_ADVANCE_REJECTED,
} as const;

export const SALARY_ADVANCE_LIMITS = {
  MAX_REASON_LENGTH: 300,
  MAX_NOTES_LENGTH: 500,
  MAX_REF_LENGTH: 80,
  MAX_SAFE_MINOR: 2_147_483_647,
  DEFAULT_CURRENCY: 'INR',
} as const;

export const SALARY_ADVANCE_CACHE_CONFIG = {
  NAMESPACE: 'admin-finance-salary-advance',
  TTL_SECONDS: 45,
} as const;

export const SALARY_ADVANCE_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  ISO_CURRENCY: /^[A-Z]{3}$/,
} as const;

export const SALARY_ADVANCE_ERROR_CODES = {
  UNAUTHENTICATED: 'SALARY_ADVANCE.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'SALARY_ADVANCE.ID.INVALID',
  INVALID_AMOUNT: 'SALARY_ADVANCE.AMOUNT.INVALID',
  INVALID_CURRENCY: 'SALARY_ADVANCE.CURRENCY.INVALID',
  INVALID_DATE: 'SALARY_ADVANCE.DATE.INVALID',
  STAFF_NOT_FOUND: 'SALARY_ADVANCE.STAFF.NOT_FOUND',
  MUTATION_FAILED: 'SALARY_ADVANCE.MUTATION.FAILED',
} as const;

export const SALARY_ADVANCE_MESSAGES = {
  RECORDED: 'Salary advance recorded successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to record salary advances.',
  ERR_INVALID_ID: 'Staff identifier must be a valid UUID.',
  ERR_INVALID_AMOUNT: 'Advance amount must be a positive integer within supported minor-unit bounds.',
  ERR_INVALID_CURRENCY: 'Currency must be an uppercase 3-letter ISO-4217 code.',
  ERR_INVALID_DATE: 'Disbursement date must be a valid ISO date string.',
  ERR_STAFF_NOT_FOUND: 'Active staff member was not found for this gym.',
  ERR_MUTATION_FAILED: 'Unable to record salary advance at this time.',
} as const;
