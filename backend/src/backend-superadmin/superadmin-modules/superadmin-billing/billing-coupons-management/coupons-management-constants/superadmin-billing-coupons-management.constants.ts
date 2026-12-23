// RESPONSIBILITY: Local constants, enums, events, error codes, and messages for billing-coupons-management (Rules 5, 50, 64, 107).
// FLOW: DTO/Repository/Orchestrator/Mapper/Exceptions -> local constants -> zero sibling imports.

/** FE-facing discount types mapped 1:1 to DB enum ('PERCENT' | 'FLAT'). */
export const COUPON_WIRE_DISCOUNT_TYPES = ['PERCENTAGE', 'EXACT'] as const;
export type CouponWireDiscountType = (typeof COUPON_WIRE_DISCOUNT_TYPES)[number];

/** FE-facing coupon status literals (INACTIVE <-> DB 'DISABLED'; DEPLETED derived on read). */
export const COUPON_WIRE_STATUSES = ['ACTIVE', 'INACTIVE', 'EXPIRED', 'DEPLETED'] as const;
export type CouponWireStatus = (typeof COUPON_WIRE_STATUSES)[number];

/** Status filter literals accepted by GET /superadmin/saas-billing/coupons. */
export const COUPON_STATUS_FILTERS = [
  'ALL',
  'ACTIVE',
  'INACTIVE',
  'DELETED',
  'EXPIRED',
  'DEPLETED',
] as const;
export type CouponStatusFilter = (typeof COUPON_STATUS_FILTERS)[number];

/** Mutable status toggle targets permitted on PATCH /:id/status. */
export const COUPON_TOGGLE_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export type CouponToggleStatus = (typeof COUPON_TOGGLE_STATUSES)[number];

/** KPI filter values matching FE SUPERADMIN_BILLING_COUPONS_KPI_TYPES 1:1. */
export const COUPON_KPI_FILTERS = ['ALL', 'ACTIVE', 'REDEEMED'] as const;
export type CouponKpiFilter = (typeof COUPON_KPI_FILTERS)[number];

/** Date range preset names accepted from FE URL state. */
export const COUPON_DATE_RANGE_FILTERS = [
  'this_month',
  'last_month',
  'last_3_months',
  'last_6_months',
  'this_year',
  'monthly',
  'yearly',
  'custom',
] as const;

/** Safe integer caps matching PostgreSQL integer columns. */
export const COUPON_LIMITS = {
  INT4_MAX: 2147483647,
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 50,
  MAX_LIMIT: 100,
  DEFAULT_CURRENCY: 'INR',
} as const;

/** Durable domain event names for transactional outbox and audit_logs (Rule 50). */
export const SUPERADMIN_COUPONS_EVENTS = {
  CREATED: 'SUPERADMIN.COUPON.CREATED',
  UPDATED: 'SUPERADMIN.COUPON.UPDATED',
  STATUS_CHANGED: 'SUPERADMIN.COUPON.STATUS_CHANGED',
  DELETED: 'SUPERADMIN.COUPON.DELETED',
  RESTORED: 'SUPERADMIN.COUPON.RESTORED',
} as const;

/** Machine-readable error codes for billing-coupons-management (Rule 64). */
export const SUPERADMIN_COUPONS_ERROR_CODES = {
  UNAUTHENTICATED: 'AUTH.TOKEN.MISSING',
  NOT_FOUND: 'SUPERADMIN.COUPON.NOT_FOUND',
  DUPLICATE_CODE: 'SUPERADMIN.COUPON.DUPLICATE_CODE',
  INVALID_PAYLOAD: 'SUPERADMIN.COUPON.INVALID_PAYLOAD',
  CONFLICT: 'SUPERADMIN.COUPON.CONFLICT',
} as const;

/** Translation keys backed by coupons-management-locales/{en,hi} (Rule 107). */
export const SUPERADMIN_COUPONS_I18N_KEYS = {
  LIST_LOADED: 'messages.billing_coupons_management.listLoaded',
  REDEMPTIONS_LOADED: 'messages.billing_coupons_management.redemptionsLoaded',
  CREATED: 'messages.billing_coupons_management.created',
  UPDATED: 'messages.billing_coupons_management.updated',
  STATUS_UPDATED: 'messages.billing_coupons_management.statusUpdated',
  DELETED: 'messages.billing_coupons_management.deleted',
  RESTORED: 'messages.billing_coupons_management.restored',
} as const;

/** Canonical success messages matching frontend contract. */
export const SUPERADMIN_COUPONS_MESSAGES = {
  LIST_LOADED: 'Coupons loaded',
  REDEMPTIONS_LOADED: 'Coupon redemptions loaded',
  CREATED: 'Coupon created',
  UPDATED: 'Coupon updated',
  STATUS_UPDATED: 'Coupon status updated',
  DELETED: 'Coupon deleted',
  RESTORED: 'Coupon restored',
} as const;
