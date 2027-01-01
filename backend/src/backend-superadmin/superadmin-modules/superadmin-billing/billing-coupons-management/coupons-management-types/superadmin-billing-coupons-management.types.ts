// RESPONSIBILITY: Declares raw SQL row, command result, and wire types for billing-coupons-management (Rule 0A.2 #7).
// FLOW: Repositories -> raw rows -> Mapper -> wire payloads matching FE CouponRecordSchema / RedemptionRecordSchema 1:1.

import type {
  CouponKpiFilter,
  CouponStatusFilter,
  CouponWireDiscountType,
  CouponWireStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-constants/superadmin-billing-coupons-management.constants';

/** Raw PostgreSQL row from platform_saas_coupons. */
export interface RawPlatformCouponRow {
  readonly id: string;
  readonly code: string;
  readonly discount_type: 'FLAT' | 'PERCENT';
  readonly discount_value_minor: number | string;
  readonly discount_percent: number | string;
  readonly currency: string;
  readonly valid_from: Date | string;
  readonly valid_until: Date | string;
  readonly max_uses: number | string | null;
  readonly used_count: number | string;
  readonly status: 'ACTIVE' | 'EXPIRED' | 'DISABLED';
  readonly deleted_at: Date | string | null;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

/** Raw PostgreSQL row from platform_saas_coupon_redemptions joined with gyms & plans. */
export interface RawCouponRedemptionRow {
  readonly id: string;
  readonly gym_name: string | null;
  readonly plan_name: string | null;
  readonly discount_applied_minor: string;
  readonly currency: string;
  readonly redeemed_at: Date | string;
}

/** Filter parameters passed to ReadRepository. */
export interface CouponListFilter {
  readonly search?: string;
  readonly status: CouponStatusFilter;
  readonly kpi: CouponKpiFilter;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly page: number;
  readonly limit: number;
}

/** Wire redemption item matching FE RedemptionRecordSchema 1:1. */
export interface CouponRedemptionWireItem {
  readonly id: string;
  readonly tenantName: string;
  readonly redeemedAt: string;
  readonly planName: string;
  readonly discountApplied: number;
  readonly currency: string;
}

/** Wire coupon item matching FE CouponRecordSchema 1:1. */
export interface CouponWireItem {
  readonly id: string;
  readonly code: string;
  readonly discountType: CouponWireDiscountType;
  readonly discountValue: number;
  readonly maxUses: number;
  readonly currentUses: number;
  readonly status: CouponWireStatus;
  readonly expiryDate: string;
  readonly isDeleted: boolean;
  readonly currency: string;
}

/** Standardized idempotent command return wrapper. */
export interface CouponCommandResult<T> {
  readonly statusCode: number;
  readonly replayed: boolean;
  readonly body: {
    success: true;
    message: string;
    data: T;
    requestId: string;
  };
}
