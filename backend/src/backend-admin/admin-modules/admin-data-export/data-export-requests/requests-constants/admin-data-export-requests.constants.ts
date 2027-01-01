// RESPONSIBILITY: Centralizes events, limits (48h expiry, 366d span), error codes, and safe messages for data-export-requests (Rules 44, 50, 95, 110).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

export const DATA_EXPORT_AUDIT_ENTITY = 'DATA_EXPORT_REQUEST';

export const DATA_EXPORT_EVENTS = {
  REQUESTED: EVENT_REGISTRY.ADMIN.EXPORT_DATA_REQUESTED,
} as const;

export const DATA_EXPORT_LIMITS = {
  EXPIRY_HOURS: 48,
  MAX_RANGE_DAYS: 366,
  MAX_PRESET_LENGTH: 40,
} as const;

export const DATA_EXPORT_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  ISO_DATE: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export const DATA_EXPORT_ERROR_CODES = {
  UNAUTHENTICATED: 'DATA_EXPORT.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'DATA_EXPORT.ID.INVALID',
  INVALID_DATES: 'DATA_EXPORT.DATES.INVALID',
  INVALID_TYPE: 'DATA_EXPORT.TYPE.INVALID',
  INVALID_FORMAT: 'DATA_EXPORT.FORMAT.INVALID',
  BRANCH_NOT_FOUND: 'DATA_EXPORT.BRANCH.NOT_FOUND',
  MUTATION_FAILED: 'DATA_EXPORT.MUTATION.FAILED',
} as const;

export const DATA_EXPORT_MESSAGES = {
  QUEUED: 'Data export request queued successfully.',
  BRANCHES_FETCHED: 'Branches loaded successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to request a data export.',
  ERR_INVALID_ID: 'Branch identifier must be a valid UUID.',
  ERR_INVALID_DATES: 'Export fromDate/toDate must be valid calendar dates with span <= 366 days.',
  ERR_INVALID_TYPE: 'Export dataType must be MEMBERS, PAYMENTS, ATTENDANCE, STAFF, or FULL_REPORT.',
  ERR_INVALID_FORMAT: 'Export format must be CSV, XLSX, or PDF.',
  ERR_BRANCH_NOT_FOUND: 'Requested branch was not found for this gym.',
  ERR_MUTATION_FAILED: 'Unable to queue data export request at this time.',
} as const;
