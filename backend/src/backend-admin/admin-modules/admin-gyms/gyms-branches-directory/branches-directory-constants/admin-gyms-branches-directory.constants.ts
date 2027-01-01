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
  QUERY_FAILED: 'GYMS.BRANCH.QUERY_FAILED',
} as const;

/** Co-located i18n message/error keys (Rule 107). */
export const BRANCH_DIRECTORY_I18N_KEYS = {
  UNAUTHENTICATED: 'errors.gyms_branches_directory.unauthenticated',
  NOT_FOUND: 'errors.gyms_branches_directory.notFound',
  INVALID_ID: 'errors.gyms_branches_directory.invalidId',
  INVALID_DATE_RANGE: 'errors.gyms_branches_directory.invalidDateRange',
  QUERY_FAILED: 'errors.gyms_branches_directory.queryFailed',
  LIST_LOADED: 'messages.gyms_branches_directory.listLoaded',
  DETAIL_LOADED: 'messages.gyms_branches_directory.detailLoaded',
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
  WEEKLY_WINDOW_DAYS: 7,
  DEFAULT_PAYMENT_LABEL: 'Membership Payment',
  DEFAULT_PLAN_LABEL: 'No Active Plan',
  DEFAULT_SHIFT_LABEL: 'Unscheduled',
  ROLLING_SORT_COLUMN: 'b.name',
} as const;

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

/** Sub-module local event constants placeholder (read-only sub-module emits zero events; Rule 0A.2 #7). */
export const BRANCH_DIRECTORY_EVENTS = {} as const;
