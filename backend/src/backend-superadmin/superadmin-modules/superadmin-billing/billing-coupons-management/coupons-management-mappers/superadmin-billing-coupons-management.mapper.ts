// RESPONSIBILITY: Pure mapper converting raw coupon/redemption SQL rows <-> DomainModel <-> FE wire DTOs (Rules 89, 122).
// FLOW: Read/Write Repositories -> Mapper -> exact FE CouponRecordSchema / RedemptionRecordSchema.

import {
  deriveWireCouponStatus,
  toWireDiscountType,
  type CouponDomainModel,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-domain/superadmin-billing-coupons-management.domain';

import type {
  CouponRedemptionWireItem,
  CouponWireItem,
  RawCouponRedemptionRow,
  RawPlatformCouponRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-types/superadmin-billing-coupons-management.types';

/** Pure mapper aligning MASTER_DB.platform_saas_coupons and redemptions with FE schemas 1:1. */
export class SuperadminBillingCouponsMapper {
  /** Converts raw coupon row into domain snapshot with honest derived EXPIRED/DEPLETED/INACTIVE status. */
  static toDomain(row: RawPlatformCouponRow, now = new Date()): CouponDomainModel {
    const validUntil =
      row.valid_until instanceof Date ? row.valid_until : new Date(row.valid_until);
    const usedCount = Math.max(0, Math.trunc(Number(row.used_count)));
    const maxUses = row.max_uses === null ? null : Math.max(1, Math.trunc(Number(row.max_uses)));
    const discountType = toWireDiscountType(row.discount_type);
    const discountValue =
      discountType === 'PERCENTAGE'
        ? Math.max(0, Math.trunc(Number(row.discount_percent)))
        : Math.max(0, Math.trunc(Number(row.discount_value_minor)));

    return {
      id: row.id,
      code: row.code,
      discountType,
      discountValue,
      maxUses: maxUses ?? usedCount,
      currentUses: usedCount,
      status: deriveWireCouponStatus(row.status, usedCount, maxUses, validUntil, now),
      expiryDate: validUntil.toISOString().slice(0, 10),
      isDeleted: row.deleted_at !== null,
      currency: row.currency.trim().toUpperCase(),
    };
  }

  /** Serializes domain model to exact FE CouponRecordSchema wire contract. */
  static toWire(model: CouponDomainModel): CouponWireItem {
    return { ...model };
  }

  /** Maps raw joined redemption row to exact FE RedemptionRecordSchema payload. */
  static redemptionToWire(row: RawCouponRedemptionRow): CouponRedemptionWireItem {
    const redeemedAt =
      row.redeemed_at instanceof Date ? row.redeemed_at : new Date(row.redeemed_at);
    return {
      id: row.id,
      tenantName: row.gym_name?.trim() || 'Deleted Gym',
      redeemedAt: redeemedAt.toISOString(),
      planName: row.plan_name?.trim() || 'Unknown Plan',
      discountApplied: Math.max(0, Math.round(Number(row.discount_applied_minor))),
      currency: row.currency.trim().toUpperCase(),
    };
  }
}
