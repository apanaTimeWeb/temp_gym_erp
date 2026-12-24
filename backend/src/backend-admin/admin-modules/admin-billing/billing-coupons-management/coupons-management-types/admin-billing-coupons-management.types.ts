// RESPONSIBILITY: Internal raw PG row types and public Rule 109 wire contracts for billing-coupons-management.
// FLOW: Repositories -> Raw*Row -> Mappers -> *Wire -> Services/Controllers.

import type {
  CouponDiscountType,
  CouponStatus,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/coupon.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Public wire DTO exposing Rule 109 explicit `*Minor` + `currency` + FE parity fields. */
export interface CouponWire {
  readonly id: string;
  readonly code: string;
  readonly description: string;
  readonly type: CouponDiscountType;
  readonly value: number;
  readonly discountValueMinor: number;
  readonly discountPercent: number;
  readonly minOrderAmountMinor: number;
  readonly minOrderAmount: number;
  readonly maxDiscountMinor: number;
  readonly maxDiscount: number;
  readonly currency: string;
  readonly usageLimit: number | null;
  readonly usedCount: number;
  readonly assignedGyms: string[];
  readonly assignedGymNames: string[];
  readonly validFrom: string;
  readonly validUntil: string;
  readonly status: CouponStatus;
  readonly createdAt: string;
}

/** Public KPI wire DTO backed strictly by real coupon & coupon_redemptions rows (Rule 118). */
export interface CouponsKpiWire {
  readonly totalCoupons: number;
  readonly activeCoupons: number;
  readonly totalRedeemed: number;
  readonly revenueLostMinor: number;
  readonly revenueLost: number;
  readonly currency: string;
  readonly hasMixedCurrencies: boolean;
}

/** Minimal branch reference DTO scoped strictly to caller gymId. */
export interface CouponBranchRefWire {
  readonly id: string;
  readonly name: string;
}

/** Paginated list response shape unwrapped by ResponseInterceptor. */
export interface CouponsListResult {
  readonly data: CouponWire[];
  readonly meta: PaginationMeta;
  readonly message: string;
}

/** Raw PostgreSQL row from TENANT_DB.coupons joined read-only with branch names. */
export interface RawCouponRow {
  readonly id: string;
  readonly gym_id: string;
  readonly code: string;
  readonly description: string;
  readonly discount_type: CouponDiscountType;
  readonly discount_value_minor: number;
  readonly discount_percent: number;
  readonly min_order_amount_minor: number;
  readonly max_discount_minor: number;
  readonly currency: string;
  readonly assigned_branch_ids: string[] | null;
  readonly assigned_branch_names: string[] | null;
  readonly valid_from_date: Date | string;
  readonly valid_until_date: Date | string;
  readonly max_uses: number | null;
  readonly used_count: number;
  readonly status: CouponStatus;
  readonly created_at: Date | string;
}

/** Raw KPI aggregate row from coupons + real unreversed coupon_redemptions. */
export interface RawCouponsKpiRow {
  readonly total_coupons: string | number;
  readonly active_coupons: string | number;
  readonly total_redeemed: string | number;
  readonly revenue_lost_minor: string | number;
  readonly distinct_currencies: string | number;
  readonly primary_currency: string | null;
}

/** Civil date window computed in tenant business_timezone. */
export interface CouponDateBounds {
  readonly today: string;
  readonly weekStart: string;
  readonly monthStart: string;
}

/** Input for persisting transactional outbox event + redacted audit log atomically. */
export interface CouponAuditEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly aggregateId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly eventPayload: Record<string, unknown>;
}
