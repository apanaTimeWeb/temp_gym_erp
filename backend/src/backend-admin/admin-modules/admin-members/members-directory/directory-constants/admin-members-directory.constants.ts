// RESPONSIBILITY: Centralizes limits, cache keys, filter enums, allowlisted sort columns, and error codes for members-directory (Rules 44, 70, 95, 106).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants (zero magic strings/numbers).

/** Canonical query filter status including derived PENDING (members with dues or pending subscription). */
export enum MemberStatusFilter {
  ALL = 'ALL',
  ACTIVE = 'ACTIVE',
  FROZEN = 'FROZEN',
  EXPIRED = 'EXPIRED',
  INACTIVE = 'INACTIVE',
  BLACKLISTED = 'BLACKLISTED',
  PENDING = 'PENDING',
}

/** Canonical member gender enum matching Rule 95 SCREAMING_SNAKE_CASE. */
export enum MemberGenderFilter {
  ALL = 'ALL',
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
}

/** Canonical expiry filter presets evaluated in tenant business_timezone (Rules 71, 95, 124). */
export enum MemberExpiryFilter {
  ALL = 'ALL',
  THIS_WEEK = 'THIS_WEEK',
  THIS_MONTH = 'THIS_MONTH',
  NEXT_MONTH = 'NEXT_MONTH',
  EXPIRED = 'EXPIRED',
  CUSTOM = 'CUSTOM',
}

/** Allowlisted sortable columns for member directory SQL queries (Rule 70 SQLi prevention). */
export const MEMBER_SORT_COLUMN_MAP = {
  name: 'm."full_name"',
  joinDate: 'COALESCE(m."joined_date", m."created_at"::date)',
  expiryDate: 'sub."end_date"',
  pendingAmount: 'm."cached_due_minor"',
  status: 'm."status"',
} as const;

export type MemberSortKey = keyof typeof MEMBER_SORT_COLUMN_MAP;
export type SortDirection = 'asc' | 'desc';

/** Query bounds, export ceiling, and default currency/timezone fallback metadata. */
export const MEMBERS_DIR_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_PAGE: 10_000,
  MAX_SEARCH_LENGTH: 120,
  MAX_PLAN_LENGTH: 80,
  MAX_EXPORT_ROWS: 5_000,
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
  DEFAULT_CURRENCY: 'INR',
} as const;

/** Scoped Redis cache metadata for masked read-only member directory projections. */
export const MEMBERS_DIR_CACHE_CONFIG = {
  NAMESPACE: 'admin-members-directory',
  LIST_PREFIX: 'list',
  SUMMARY_PREFIX: 'summary',
  TTL_SECONDS: 60,
} as const;

/** Masking constants and regex patterns reused across validators and mappers. */
export const MEMBERS_DIR_MASK_PREFIX = '••••';
export const MEMBERS_DIR_AUDIT_ENTITY = 'members';
export const MEMBERS_DIR_EXPORT_AUDIT_ACTION = 'MEMBERS.DIRECTORY.EXPORTED';

export const MEMBERS_DIR_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  CIVIL_DATE: /^(\d{4})-(\d{2})-(\d{2})$/,
} as const;

/** Canonical CSV header matching AdminMembersCreateExportCsv.ts (7 non-PII, non-financial fields). */
export const MEMBERS_DIR_CSV_HEADERS = [
  'ID',
  'Name',
  'Branch',
  'Plan',
  'Status',
  'Join Date',
  'Expiry Date',
] as const;

/** Stable machine-readable error codes for `admin-members/members-directory` (never translated). */
export const MEMBERS_DIR_ERROR_CODES = {
  UNAUTHENTICATED: 'MEMBERS_DIR.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'MEMBERS_DIR.ID.INVALID',
  INVALID_BRANCH_ID: 'MEMBERS_DIR.BRANCH_ID.INVALID',
  INVALID_EXPIRY_RANGE: 'MEMBERS_DIR.EXPIRY.INVALID_RANGE',
  NOT_FOUND: 'MEMBERS_DIR.MEMBER.NOT_FOUND',
  EXPORT_LIMIT_EXCEEDED: 'MEMBERS_DIR.EXPORT.LIMIT_EXCEEDED',
  QUERY_FAILED: 'MEMBERS_DIR.QUERY.FAILED',
} as const;

/** Public safe fallback messages (zero raw exception/SQL leakage). */
export const MEMBERS_DIR_MESSAGES = {
  LIST_LOADED: 'Member directory loaded successfully.',
  SUMMARY_LOADED: 'Member summary loaded successfully.',
  DETAIL_LOADED: 'Member details loaded successfully.',
  EXPORT_READY: 'Member export ready.',
  ERR_UNAUTHENTICATED: 'Authentication required to access member directory.',
  ERR_INVALID_ID: 'Member identifier must be a valid UUID.',
  ERR_INVALID_BRANCH_ID: 'Branch identifier must be a valid UUID.',
  ERR_INVALID_EXPIRY_RANGE: 'Expiry date range must contain valid calendar dates with start <= end.',
  ERR_NOT_FOUND: 'Member was not found for this gym.',
  ERR_EXPORT_LIMIT: 'Export exceeds 5,000 rows. Narrow filters or use async Data Export.',
  ERR_QUERY_FAILED: 'Unable to load member directory at this time.',
} as const;
