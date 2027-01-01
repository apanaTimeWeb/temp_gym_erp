// RESPONSIBILITY: OpenAPI/Swagger response DTO schemas for coupons endpoints (Rules 12, 82A, 95, 109, 116).
// FLOW: Controllers declare @ApiResponse({ type }) -> accurate OpenAPI contract without raw entity leaks.

import { ApiProperty } from '@nestjs/swagger';

import {
  CouponDiscountType,
  CouponStatus,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/coupon.entity';

import type {
  CouponBranchRefWire,
  CouponsKpiWire,
  CouponWire,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-types/admin-billing-coupons-management.types';

/** Swagger schema for a single coupon record. */
export class CouponResponseDto implements CouponWire {
  @ApiProperty() id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() description!: string;
  @ApiProperty({ enum: CouponDiscountType }) type!: CouponDiscountType;
  @ApiProperty() value!: number;
  @ApiProperty() discountValueMinor!: number;
  @ApiProperty() discountPercent!: number;
  @ApiProperty() minOrderAmountMinor!: number;
  @ApiProperty() minOrderAmount!: number;
  @ApiProperty() maxDiscountMinor!: number;
  @ApiProperty() maxDiscount!: number;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty({ nullable: true }) usageLimit!: number | null;
  @ApiProperty() usedCount!: number;
  @ApiProperty({ type: [String] }) assignedGyms!: string[];
  @ApiProperty({ type: [String] }) assignedGymNames!: string[];
  @ApiProperty({ example: '2026-01-01' }) validFrom!: string;
  @ApiProperty({ example: '2026-12-31' }) validUntil!: string;
  @ApiProperty({ enum: CouponStatus }) status!: CouponStatus;
  @ApiProperty() createdAt!: string;
}

/** Swagger schema for `GET /api/v1/admin/coupons/kpis`. */
export class CouponsKpiResponseDto implements CouponsKpiWire {
  @ApiProperty() totalCoupons!: number;
  @ApiProperty() activeCoupons!: number;
  @ApiProperty() totalRedeemed!: number;
  @ApiProperty({ description: 'Actual sum of unreversed coupon_redemptions.discount_minor (Rule 118).' })
  revenueLostMinor!: number;
  @ApiProperty() revenueLost!: number;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() hasMixedCurrencies!: boolean;
}

/** Swagger schema for `GET /api/v1/admin/coupons/branch-references`. */
export class CouponBranchRefResponseDto implements CouponBranchRefWire {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
}
