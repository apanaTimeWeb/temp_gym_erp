// RESPONSIBILITY: Centralizes limits, enums, sort allowlist, cache settings, error codes, and safe messages for inquiries-pipeline (Rules 5, 44, 70, 95, 106).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

import { InquiryStatus } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/inquiry.entity';

/** Status filter values accepted on GET /api/v1/manager/inquiries (includes ALL/All sentinels for FE parity). */
export enum InquiryStatusFilter {
  ALL = 'ALL',
  ALL_TITLE = 'All',
  NEW = 'NEW',
  FOLLOW_UP = 'FOLLOW_UP',
  CONTACTED = 'CONTACTED',
  TRIAL_BOOKED = 'TRIAL_BOOKED',
  CONVERTED = 'CONVERTED',
  LOST = 'LOST',
}

/** Supported date-range filter presets matching frontend query parameters. */
export enum InquiryDateRangeFilter {
  ALL = 'all',
  TODAY = 'today',
  THIS_WEEK = 'this_week',
  WEEKLY = 'weekly',
  THIS_MONTH = 'this_month',
  LAST_MONTH = 'last_month',
  LAST_3_MONTHS = 'last_3_months',
  THIS_YEAR = 'this_year',
  CUSTOM = 'custom',
}

/** Supported billing cycles for lead-to-member conversion. */
export enum InquiryBillingCycle {
  ONE_MONTH = 'ONE_MONTH',
  THREE_MONTHS = 'THREE_MONTHS',
  SIX_MONTHS = 'SIX_MONTHS',
  TWELVE_MONTHS = 'TWELVE_MONTHS',
  CUSTOM = 'CUSTOM',
}

/** Supported genders during lead conversion (exact parity with frontend enum). */
export enum InquiryLeadGender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
}

/** Supported payment methods when initial payment is collected during lead conversion (Rule 118). */
export enum InquiryPaymentMethod {
  CASH = 'CASH',
  UPI = 'UPI',
  CARD = 'CARD',
  BANK_TRANSFER = 'BANK_TRANSFER',
  CHEQUE = 'CHEQUE',
  ONLINE_GATEWAY = 'ONLINE_GATEWAY',
}

/** Allowlisted sortable SQL columns for inquiries list (Rule 92 SQLi prevention). */
export const INQUIRY_SORT_COLUMN_MAP = {
  createdAt: 'i."created_at"',
  name: 'i."full_name"',
  status: 'i."status"',
  followUpDate: 'i."follow_up_date"',
  interest: 'i."interest"',
} as const;

export type InquirySortKey = keyof typeof INQUIRY_SORT_COLUMN_MAP;
export type InquirySortDirection = 'asc' | 'desc';

/** Query bounds, validation limits, and tenant defaults. */
export const INQUIRY_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_SEARCH_LENGTH: 120,
  MIN_NAME_LENGTH: 2,
  MAX_NAME_LENGTH: 120,
  MAX_PHONE_LENGTH: 20,
  MAX_EMAIL_LENGTH: 254,
  MAX_INTEREST_LENGTH: 120,
  MAX_SOURCE_LENGTH: 64,
  MAX_NOTES_LENGTH: 2000,
  MAX_FOLLOW_UP_LOGS: 100,
  MAX_ADDRESS_LENGTH: 500,
  MAX_MEDICAL_LENGTH: 1000,
  MAX_CUSTOM_DAYS: 1095,
  MAX_AMOUNT_MINOR: 100_000_000,
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
  DEFAULT_CURRENCY: 'INR',
} as const;

/** Scoped Redis cache config (invalidated strictly onAfterCommit — Rule 106). */
export const INQUIRY_CACHE_CONFIG = {
  NAMESPACE: 'manager-inquiries-pipeline',
  STATS_PREFIX: 'stats',
  PLANS_PREFIX: 'plans',
  PLANS_SNAPSHOT_PREFIX: 'plans-snapshot',
  TTL_SECONDS: 45,
} as const;

/** System Chart of Accounts codes used for balanced double-entry ledger posting (Rule 119). */
export const INQUIRY_LEDGER_ACCOUNTS = {
  CASH_CODE: 'ASSET_CASH',
  CASH_NAME: 'Cash in Hand',
  BANK_CODE: 'ASSET_BANK',
  BANK_NAME: 'Bank & Digital Collections',
  MEMBERSHIP_REVENUE_CODE: 'REV_MEMBERSHIP',
  MEMBERSHIP_REVENUE_NAME: 'Membership Subscription Revenue',
} as const;

export const INQUIRY_AUDIT_ENTITY = 'inquiries';
export const INQUIRY_STATUS_ENUM = InquiryStatus;
export const INQUIRY_FOLLOW_UP_STATUSES: readonly InquiryStatus[] = [
  InquiryStatus.FOLLOW_UP,
  InquiryStatus.CONTACTED,
  InquiryStatus.TRIAL_BOOKED,
] as const;

export const INQUIRY_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  PHONE: /^\+?[0-9]{10,15}$/,
  AADHAAR: /^\d{12}$/,
  ISO_DATE: /^\d{4}-\d{2}-\d{2}$/,
} as const;

/** Stable machine-readable error codes (never translated — Rule 64). */
export const INQUIRY_ERROR_CODES = {
  UNAUTHENTICATED: 'INQUIRIES.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'INQUIRIES.ID.INVALID',
  INVALID_DATE_RANGE: 'INQUIRIES.DATE_RANGE.INVALID',
  INVALID_CONVERSION: 'INQUIRIES.CONVERSION.INVALID',
  NOT_FOUND: 'INQUIRIES.INQUIRY.NOT_FOUND',
  PLAN_NOT_FOUND: 'INQUIRIES.PLAN.NOT_FOUND',
  PLAN_PRICE_MISSING: 'INQUIRIES.PLAN.PRICE_MISSING',
  ALREADY_CONVERTED: 'INQUIRIES.INQUIRY.ALREADY_CONVERTED',
  MEMBER_ALREADY_EXISTS: 'INQUIRIES.MEMBER.ALREADY_EXISTS',
  QUERY_FAILED: 'INQUIRIES.QUERY.FAILED',
  MUTATION_FAILED: 'INQUIRIES.MUTATION.FAILED',
} as const;

/** Public safe fallback messages matching i18n keys (zero raw SQL/exception leaks — Rule 107). */
export const INQUIRY_MESSAGES = {
  LIST_LOADED: 'Inquiries loaded successfully.',
  DETAIL_LOADED: 'Inquiry details loaded successfully.',
  STATS_LOADED: 'Inquiry pipeline statistics loaded successfully.',
  PLANS_LOADED: 'Inquiry plan options loaded successfully.',
  PLANS_SNAPSHOT_LOADED: 'Membership plan pricing snapshot loaded successfully.',
  CREATED: 'Inquiry created successfully.',
  UPDATED: 'Inquiry updated successfully.',
  DELETED: 'Inquiry deleted successfully.',
  CONVERTED: 'Inquiry converted to member successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access inquiries.',
  ERR_INVALID_ID: 'Inquiry identifier must be a valid UUID.',
  ERR_INVALID_DATE_RANGE: 'Start date cannot be after end date.',
  ERR_INVALID_CONVERSION: 'Invalid lead conversion parameters.',
  ERR_NOT_FOUND: 'Inquiry was not found for this branch.',
  ERR_PLAN_NOT_FOUND: 'Selected membership plan was not found for this gym.',
  ERR_PLAN_PRICE_MISSING: 'Selected membership plan does not have a valid price configured for this billing cycle.',
  ERR_ALREADY_CONVERTED: 'This inquiry has already been converted to a member.',
  ERR_MEMBER_ALREADY_EXISTS: 'A member with this phone number or email already exists.',
  ERR_QUERY_FAILED: 'Unable to load inquiries at this time.',
  ERR_MUTATION_FAILED: 'Unable to save inquiry changes at this time.',
} as const;
