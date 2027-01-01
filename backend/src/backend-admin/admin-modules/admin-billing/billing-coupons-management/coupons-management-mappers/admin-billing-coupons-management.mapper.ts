// RESPONSIBILITY: Pure mappers converting TENANT_DB coupon & KPI rows into Rule 109 wire DTOs.
// FLOW: ReadRepository -> mapCouponRowToWire() / mapCouponsKpiRowToWire() -> Services.

import { COUPONS_LIMITS } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-constants/admin-billing-coupons-management.constants';
import {
  formatCivilDate,
  resolveEffectiveStatus,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-domain/admin-billing-coupons-management.domain';
import { CouponDiscountType } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/coupon.entity';

import type {
  CouponsKpiWire,
  CouponWire,
  RawCouponRow,
  RawCouponsKpiRow,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-types/admin-billing-coupons-management.types';

function toNonNegInt(raw: number | string | null | undefined): number {
  const n = Number(raw ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}

/** Maps a raw coupons row into a Rule 109 compliant CouponWire DTO with tenant-timezone expiry status. */
export function mapCouponRowToWire(row: RawCouponRow, today: string): CouponWire {
  const validFrom = formatCivilDate(row.valid_from_date);
  const validUntil = formatCivilDate(row.valid_until_date);
  const isPercent = row.discount_type === CouponDiscountType.PERCENT;
  const discountValueMinor = toNonNegInt(row.discount_value_minor);
  const discountPercent = toNonNegInt(row.discount_percent);
  const minOrderAmountMinor = toNonNegInt(row.min_order_amount_minor);
  const maxDiscountMinor = toNonNegInt(row.max_discount_minor);
  const assignedGyms =
    Array.isArray(row.assigned_branch_ids) && row.assigned_branch_ids.length > 0
      ? row.assigned_branch_ids
      : [COUPONS_LIMITS.ALL_SENTINEL];
  const assignedGymNames = assignedGyms.includes(COUPONS_LIMITS.ALL_SENTINEL)
    ? [COUPONS_LIMITS.ALL_GYMS_LABEL]
    : Array.isArray(row.assigned_branch_names)
      ? row.assigned_branch_names
      : [];

  return {
    id: row.id,
    code: row.code,
    description: row.description ?? '',
    type: row.discount_type,
    value: isPercent ? discountPercent : discountValueMinor,
    discountValueMinor,
    discountPercent,
    minOrderAmountMinor,
    minOrderAmount: minOrderAmountMinor,
    maxDiscountMinor,
    maxDiscount: maxDiscountMinor,
    currency: row.currency || COUPONS_LIMITS.DEFAULT_CURRENCY,
    usageLimit: row.max_uses === null ? null : toNonNegInt(row.max_uses),
    usedCount: toNonNegInt(row.used_count),
    assignedGyms,
    assignedGymNames,
    validFrom,
    validUntil,
    status: resolveEffectiveStatus(row.status, validUntil, today),
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at ?? ''),
  };
}

/** Maps raw KPI counts backed by real coupon_redemptions into CouponsKpiWire. */
export function mapCouponsKpiRowToWire(row: RawCouponsKpiRow): CouponsKpiWire {
  const revenueLostMinor = toNonNegInt(row.revenue_lost_minor);
  const distinctCurrencies = toNonNegInt(row.distinct_currencies);
  return {
    totalCoupons: toNonNegInt(row.total_coupons),
    activeCoupons: toNonNegInt(row.active_coupons),
    totalRedeemed: toNonNegInt(row.total_redeemed),
    revenueLostMinor,
    revenueLost: revenueLostMinor,
    currency: row.primary_currency || COUPONS_LIMITS.DEFAULT_CURRENCY,
    hasMixedCurrencies: distinctCurrencies > 1,
  };
}
