// RESPONSIBILITY: Centralizes feature-local constants, error codes, event names, and query limits for billing-plans-management (Rules 50, 64).
// FLOW: DTOs, Domain, Repositories, Services, Controllers -> constants -> strict contract parity.

/** Machine-readable 3-part DOMAIN.ENTITY.REASON error codes (Rule 64). */
export const SUPERADMIN_PLANS_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'PLAN.AUTH.UNAUTHENTICATED',
  NOT_FOUND: 'PLAN.RECORD.NOT_FOUND',
  DUPLICATE_NAME: 'PLAN.NAME.DUPLICATE',
  HAS_ACTIVE_TENANTS: 'PLAN.DELETE.HAS_ACTIVE_TENANTS',
  INVALID_PAYLOAD: 'PLAN.PAYLOAD.INVALID',
  CONFLICT: 'PLAN.RECORD.CONFLICT',
  UPGRADE_NOT_FOUND: 'PLAN.UPGRADE_REQUEST.NOT_FOUND',
  UPGRADE_ALREADY_DECIDED: 'PLAN.UPGRADE_REQUEST.ALREADY_DECIDED',
} as const);

/** Durable transactional outbox event names (Rule 50). */
export const SUPERADMIN_PLANS_EVENTS = Object.freeze({
  CREATED: 'SUPERADMIN.PLAN.CREATED',
  UPDATED: 'SUPERADMIN.PLAN.UPDATED',
  ARCHIVED: 'SUPERADMIN.PLAN.ARCHIVED',
  DELETED: 'SUPERADMIN.PLAN.DELETED',
  UPGRADE_APPROVED: 'SUPERADMIN.UPGRADE_REQUEST.APPROVED',
  UPGRADE_REJECTED: 'SUPERADMIN.UPGRADE_REQUEST.REJECTED',
} as const);

/** Allowed status filters from FE url_config / list controls. */
export const PLAN_STATUS_FILTERS = ['ALL', 'ACTIVE', 'ARCHIVED'] as const;

/** Allowlisted sort columns preventing SQL injection in ORDER BY. */
export const PLAN_SORT_FIELDS = ['name', 'priceMonthly', 'maxMembers'] as const;

/** Sort direction literals. */
export const PLAN_SORT_ORDERS = ['asc', 'desc'] as const;

/** Bounded query ceilings and idempotency scope constants (Rule 94). */
export const SUPERADMIN_PLANS_LIMITS = Object.freeze({
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 50,
  MAX_LIMIT: 100,
  MAX_FEATURES: 50,
  MAX_CONTROLS_ROWS: 100,
  DEFAULT_CURRENCY: 'INR',
  IDEMPOTENCY_SCOPE: 'GLOBAL_SUPERADMIN',
  CREATE_ENDPOINT: 'POST /api/v1/superadmin/saas-billing/plans',
  UPDATE_ENDPOINT: 'PATCH /api/v1/superadmin/saas-billing/plans/:id',
  ARCHIVE_ENDPOINT: 'PATCH /api/v1/superadmin/saas-billing/plans/:id/archive',
  DELETE_ENDPOINT: 'DELETE /api/v1/superadmin/saas-billing/plans/:id',
  APPROVE_UPGRADE_ENDPOINT: 'POST /api/v1/superadmin/saas-billing/plans/upgrade-requests/:id/approve',
  REJECT_UPGRADE_ENDPOINT: 'POST /api/v1/superadmin/saas-billing/plans/upgrade-requests/:id/reject',
} as const);
