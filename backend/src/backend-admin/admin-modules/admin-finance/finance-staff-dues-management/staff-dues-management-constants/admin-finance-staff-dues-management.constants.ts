// RESPONSIBILITY: Centralizes cache config, event name, limits, error codes, and safe messages for finance-staff-dues-management (Rules 44, 50, 95, 106, 109, 118).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

export const STAFF_DUES_AUDIT_ENTITY = 'STAFF_DUE';

export const STAFF_DUES_EVENTS = {
  PAID: EVENT_REGISTRY.ADMIN.FINANCE_STAFF_DUE_PAID,
} as const;

export const STAFF_DUES_LIMITS = {
  MAX_NOTES_LENGTH: 500,
  MAX_REF_LENGTH: 80,
  MAX_SAFE_MINOR: 2_147_483_647,
  DEFAULT_CURRENCY: 'INR',
} as const;

export const STAFF_DUES_CACHE_CONFIG = {
  NAMESPACE: 'admin-finance-staff-dues',
  TTL_SECONDS: 45,
} as const;

export const STAFF_DUES_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  ISO_CURRENCY: /^[A-Z]{3}$/,
} as const;

export const STAFF_DUES_ERROR_CODES = {
  UNAUTHENTICATED: 'STAFF_DUES.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'STAFF_DUES.ID.INVALID',
  INVALID_AMOUNT: 'STAFF_DUES.AMOUNT.INVALID',
  EXCEEDS_DUE: 'STAFF_DUES.AMOUNT.EXCEEDS_DUE',
  INVALID_CURRENCY: 'STAFF_DUES.CURRENCY.INVALID',
  INVALID_DATE: 'STAFF_DUES.DATE.INVALID',
  STAFF_NOT_FOUND: 'STAFF_DUES.STAFF.NOT_FOUND',
  MUTATION_FAILED: 'STAFF_DUES.MUTATION.FAILED',
} as const;

export const STAFF_DUES_MESSAGES = {
  PAID: 'Staff due payment recorded successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to settle staff dues.',
  ERR_INVALID_ID: 'Staff identifier must be a valid UUID.',
  ERR_INVALID_AMOUNT: 'Payment amount must be a positive integer within supported minor-unit bounds.',
  ERR_EXCEEDS_DUE: 'Payment amount exceeds the current outstanding staff due balance.',
  ERR_INVALID_CURRENCY: 'Currency must be an uppercase 3-letter ISO-4217 code.',
  ERR_INVALID_DATE: 'Payment date must be a valid ISO date string.',
  ERR_STAFF_NOT_FOUND: 'Active staff member was not found for this gym.',
  ERR_MUTATION_FAILED: 'Unable to record staff due payment at this time.',
} as const;
