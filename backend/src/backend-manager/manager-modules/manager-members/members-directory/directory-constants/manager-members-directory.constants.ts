// RESPONSIBILITY: Central constants for manager members-directory bounds, enums, events, and messages (Rules 50, 95, 107, 109).
// FLOW: DTOs, domain, repos, services, and controllers -> MANAGER_MEMBERS_*.

/** Validation & pagination limits aligned with TENANT_DB.members & catalog migrations. */
export const MANAGER_MEMBERS_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 120,
  EMAIL_MAX: 254,
  PHONE_MIN: 7,
  PHONE_MAX: 20,
  ADDRESS_MAX: 500,
  MEDICAL_MAX: 1000,
  SEARCH_MAX: 120,
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 1000,
  RECENT_PAYMENTS_LIMIT: 5,
  HISTORY_LIMIT: 100,
  MAX_AMOUNT_MINOR: 1_000_000_000,
  MAX_CUSTOM_DAYS: 3650,
  DEFAULT_CURRENCY: 'INR',
} as const;

/** Durable domain event names registered in EVENT_REGISTRY.MANAGER (Rule 50). */
export const MANAGER_MEMBERS_EVENTS = {
  CREATED: 'MEMBERS.MEMBER.CREATED',
  UPDATED: 'MEMBERS.MEMBER.UPDATED',
  DELETED: 'MEMBERS.MEMBER.DELETED',
  RENEWED: 'MEMBERS.MEMBER.RENEWED',
  PAYMENT_RECORDED: 'MEMBERS.PAYMENT.RECORDED',
  DIET_ASSIGNED: 'MEMBERS.DIET_PLAN.ASSIGNED',
  WORKOUT_ASSIGNED: 'MEMBERS.WORKOUT_PLAN.ASSIGNED',
} as const;

/** Error codes following DOMAIN.ENTITY.REASON convention (Rule 11). */
export const MANAGER_MEMBERS_ERROR_CODES = {
  UNAUTHENTICATED: 'MEMBERS.AUTH.UNAUTHENTICATED',
  NOT_FOUND: 'MEMBERS.MEMBER.NOT_FOUND',
  PLAN_NOT_FOUND: 'MEMBERS.PLAN.NOT_FOUND',
  DIET_NOT_FOUND: 'MEMBERS.DIET_PLAN.NOT_FOUND',
  WORKOUT_NOT_FOUND: 'MEMBERS.WORKOUT_PLAN.NOT_FOUND',
  DUPLICATE_MEMBER: 'MEMBERS.MEMBER.DUPLICATE',
  INVALID_DATE_RANGE: 'MEMBERS.FILTER.INVALID_DATE_RANGE',
  INVALID_PAYMENT_AMOUNT: 'MEMBERS.PAYMENT.INVALID_AMOUNT',
  EMPTY_UPDATE: 'MEMBERS.MEMBER.EMPTY_UPDATE',
  CONSTRAINT_VIOLATION: 'MEMBERS.MEMBER.VALIDATION_FAILED',
  QUERY_FAILED: 'MEMBERS.QUERY.FAILED',
} as const;

/** Safe public response messages. */
export const MANAGER_MEMBERS_MESSAGES = {
  LIST_FETCHED: 'Members fetched successfully.',
  EXPORT_FETCHED: 'Members export fetched successfully.',
  CREATED: 'Member created successfully.',
  UPDATED: 'Member updated successfully.',
  DELETED: 'Member deleted successfully.',
  RENEWED: 'Membership renewed successfully.',
  PAYMENT_RECORDED: 'Payment recorded successfully.',
  DIET_ASSIGNED: 'Diet plan assigned successfully.',
  WORKOUT_ASSIGNED: 'Workout plan assigned successfully.',
} as const;

/** Allowlisted sort column mapping preventing SQL injection (Rule 21). */
export const MANAGER_MEMBERS_SORT_COLUMNS: Record<string, string> = {
  name: 'm."full_name"',
  joinDate: 'COALESCE(m."joined_date", m."created_at"::date)',
  expiryDate: 'sub."end_date"',
  paidAmount: 'm."cached_paid_minor"',
  status: 'm."status"',
};

/** FE billing cycle values. */
export const MANAGER_BILLING_CYCLES = ['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY', 'CUSTOM'] as const;
export type ManagerBillingCycle = (typeof MANAGER_BILLING_CYCLES)[number];

/** FE status filter values. */
export const MANAGER_MEMBER_FE_STATUSES = ['ACTIVE', 'PENDING', 'EXPIRED', 'FROZEN', 'SUSPENDED', 'BANNED'] as const;
export type ManagerMemberFeStatus = (typeof MANAGER_MEMBER_FE_STATUSES)[number];

/** Canonical endpoint identifiers stored in durable idempotency_keys (Rule 103). */
export const MANAGER_MEMBERS_ENDPOINTS = {
  CREATE: 'POST /api/v1/manager/members',
  UPDATE: 'PATCH /api/v1/manager/members/:id',
  DELETE: 'DELETE /api/v1/manager/members/:id',
  RENEW: 'POST /api/v1/manager/members/:id/renew',
  PAYMENT: 'POST /api/v1/manager/members/:id/payments',
  DIET: 'POST /api/v1/manager/members/:id/diet-plans',
  WORKOUT: 'POST /api/v1/manager/members/:id/workouts',
} as const;
