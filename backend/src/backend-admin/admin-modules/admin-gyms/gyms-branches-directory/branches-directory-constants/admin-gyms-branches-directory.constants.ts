// RESPONSIBILITY: Centralizes canonical enums, error codes, query allowlists, and bounds for gyms-branches-directory (Rules 5, 64, 92, 95, 107).
// FLOW: Sub-module DTOs, services, exceptions, repositories, mappers -> constants.

/** Canonical branch operational status enum (Rule 95 SCREAMING_SNAKE_CASE). */
export enum BranchStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

/** Query filter enum allowing all statuses or a single canonical BranchStatus. */
export enum BranchStatusFilter {
  ALL = 'ALL',
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

/** Branch staff status enum projected in detail drawer (mirrors DB staff_status_enum minus TERMINATED). */
export enum BranchStaffDirectoryStatus {
  ACTIVE = 'ACTIVE',
  ON_LEAVE = 'ON_LEAVE',
  INACTIVE = 'INACTIVE',
}

/** Branch member status enum projected in detail drawer (mirrors DB members_status_enum minus BLACKLISTED). */
export enum BranchMemberDirectoryStatus {
  ACTIVE = 'ACTIVE',
  FROZEN = 'FROZEN',
  EXPIRED = 'EXPIRED',
  INACTIVE = 'INACTIVE',
}

/** Time-range filter matching frontend ADMIN_GYMS_BRANCHES_DIRECTORY_API query contract. */
export enum BranchTimeRange {
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  YEARLY = 'yearly',
  CUSTOM = 'custom',
}

/** Machine-readable DOMAIN.ENTITY.REASON error codes (Rule 64). */
export const BRANCH_DIRECTORY_ERROR_CODES = {
  UNAUTHENTICATED: 'GYMS.BRANCH.UNAUTHENTICATED',
  NOT_FOUND: 'GYMS.BRANCH.NOT_FOUND',
  INVALID_ID: 'GYMS.BRANCH.INVALID_ID',
  INVALID_DATE_RANGE: 'GYMS.BRANCH.INVALID_DATE_RANGE',
  INVALID_TIME_RANGE: 'GYMS.BRANCH.INVALID_TIME_RANGE',
  INVALID_TIMEZONE: 'GYMS.BRANCH.INVALID_TIMEZONE',
  DUPLICATE_CODE: 'GYMS.BRANCH.DUPLICATE_CODE',
  QUOTA_EXCEEDED: 'GYMS.BRANCH.QUOTA_EXCEEDED',
  LAST_ACTIVE_BRANCH: 'GYMS.BRANCH.LAST_ACTIVE_BRANCH',
  INVALID_STATUS_TRANSITION: 'GYMS.BRANCH.INVALID_STATUS_TRANSITION',
  EMPTY_UPDATE: 'GYMS.BRANCH.EMPTY_UPDATE',
  QUERY_FAILED: 'GYMS.BRANCH.QUERY_FAILED',
  MUTATION_FAILED: 'GYMS.BRANCH.MUTATION_FAILED',
} as const;

/** Co-located i18n message/error keys (Rule 107). */
export const BRANCH_DIRECTORY_I18N_KEYS = {
  UNAUTHENTICATED: 'errors.gyms_branches_directory.unauthenticated',
  NOT_FOUND: 'errors.gyms_branches_directory.notFound',
  INVALID_ID: 'errors.gyms_branches_directory.invalidId',
  INVALID_DATE_RANGE: 'errors.gyms_branches_directory.invalidDateRange',
  INVALID_TIME_RANGE: 'errors.gyms_branches_directory.invalidTimeRange',
  INVALID_TIMEZONE: 'errors.gyms_branches_directory.invalidTimezone',
  DUPLICATE_CODE: 'errors.gyms_branches_directory.duplicateCode',
  QUOTA_EXCEEDED: 'errors.gyms_branches_directory.quotaExceeded',
  LAST_ACTIVE_BRANCH: 'errors.gyms_branches_directory.lastActiveBranch',
  INVALID_STATUS_TRANSITION: 'errors.gyms_branches_directory.invalidStatusTransition',
  EMPTY_UPDATE: 'errors.gyms_branches_directory.emptyUpdate',
  QUERY_FAILED: 'errors.gyms_branches_directory.queryFailed',
  MUTATION_FAILED: 'errors.gyms_branches_directory.mutationFailed',
  LIST_LOADED: 'messages.gyms_branches_directory.listLoaded',
  DETAIL_LOADED: 'messages.gyms_branches_directory.detailLoaded',
  CREATED: 'messages.gyms_branches_directory.created',
  UPDATED: 'messages.gyms_branches_directory.updated',
  STATUS_CHANGED: 'messages.gyms_branches_directory.statusChanged',
} as const;

/** Bounds & defaults preventing unbounded detail payloads and DoS date windows. */
export const BRANCH_DIRECTORY_LIMITS = {
  DEFAULT_CURRENCY: 'INR',
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
  MAX_SEARCH_LENGTH: 120,
  MAX_CUSTOM_RANGE_DAYS: 3660,
  MAX_REVENUE_ITEMS: 50,
  MAX_EXPENSE_ITEMS: 50,
  MAX_STAFF_ITEMS: 100,
  MAX_STUDENT_ITEMS: 100,
  MAX_BRANCH_CODE_LENGTH: 32,
  MIN_BRANCH_CODE_LENGTH: 2,
  MAX_BRANCH_NAME_LENGTH: 120,
  MIN_BRANCH_NAME_LENGTH: 2,
  MAX_GST_LENGTH: 20,
  MAX_PHONE_LENGTH: 20,
  MAX_EMAIL_LENGTH: 254,
  MAX_ADDRESS_LENGTH: 300,
  MAX_CITY_LENGTH: 120,
  MAX_STATE_LENGTH: 120,
  MAX_TIMEZONE_LENGTH: 64,
  MAX_CURRENCY_LENGTH: 3,
  MAX_CAPACITY_LIMIT: 100_000,
  MAX_REASON_LENGTH: 300,
  WEEKLY_WINDOW_DAYS: 7,
  DEFAULT_PAYMENT_LABEL: 'Membership Payment',
  DEFAULT_PLAN_LABEL: 'No Active Plan',
  DEFAULT_SHIFT_LABEL: 'Unscheduled',
  ROLLING_SORT_COLUMN: 'b.name',
} as const;

/** Canonical entity name persisted in TENANT_DB.audit_logs (Rule 30). */
export const BRANCH_AUDIT_ENTITY_TYPE = 'BRANCH' as const;

/** Canonical settled payment statuses included in recognized revenue (Rule 118). */
export const BRANCH_REVENUE_SETTLED_STATUSES = ['PAID', 'COMPLETED', 'SETTLED'] as const;

/** Canonical finalized refund statuses deducted from recognized revenue (Rule 118). */
export const BRANCH_REFUND_FINALIZED_STATUSES = ['PROCESSED', 'DISBURSED'] as const;

/** Strict allowlist for branch list ordering (Rule 92). */
export const BRANCH_ALLOWED_SORT_COLUMNS = {
  name: 'b.name',
  createdAt: 'b.created_at',
} as const;

/** Union of allowed branch sort column keys. */
export type BranchSortKey = keyof typeof BRANCH_ALLOWED_SORT_COLUMNS;

/** Sub-module local durable outbox event constants (Rules 0A.2 #7, 50). */
export const BRANCH_DIRECTORY_EVENTS = {
  CREATED: 'GYMS.BRANCH.CREATED',
  UPDATED: 'GYMS.BRANCH.UPDATED',
  STATUS_CHANGED: 'GYMS.BRANCH.STATUS_CHANGED',
} as const;

/** Strict allowlist of mutable SQL columns for TENANT_DB.branches updates (Rule 92). */
export const ALLOWED_BRANCH_UPDATE_COLUMNS = {
  code: 'code',
  name: 'name',
  gstNumber: 'gst_number',
  phone: 'phone',
  email: 'email',
  address: 'address',
  city: 'city',
  state: 'state',
  openingTime: 'opening_time',
  closingTime: 'closing_time',
  maxCapacity: 'max_capacity',
  timezone: 'timezone',
  isPrimary: 'is_primary',
} as const;
