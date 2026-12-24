// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.coupons (Rules 0G, 39A, 58, 71, 72, 95, 109).
// FLOW: admin-billing/billing-coupons-management -> CouponEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Discount type enum for tenant promo coupons (Rule 95 SCREAMING_SNAKE_CASE). */
export enum CouponDiscountType {
  FLAT = 'FLAT',
  PERCENT = 'PERCENT',
}

/** Operational lifecycle status for tenant coupons (Rule 95 SCREAMING_SNAKE_CASE). */
export enum CouponStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  DISABLED = 'DISABLED',
}

/** Gym-level promotional coupon entity using calendar YYYY-MM-DD dates & integer minor units (Rules 71, 109). */
@Entity({ name: 'coupons' })
export class CouponEntity extends BaseTenantEntity {
  @Column({ name: 'code', type: 'varchar', length: 40 })
  code!: string;

  @Column({ name: 'description', type: 'varchar', length: 300, default: '' })
  description!: string;

  @Column({
    name: 'discount_type',
    type: 'enum',
    enum: CouponDiscountType,
    enumName: 'coupons_discount_type_enum',
  })
  discountType!: CouponDiscountType;

  @Column({ name: 'discount_value_minor', type: 'integer', default: 0 })
  discountValueMinor!: number;

  @Column({ name: 'discount_percent', type: 'integer', default: 0 })
  discountPercent!: number;

  @Column({ name: 'min_order_amount_minor', type: 'integer', default: 0 })
  minOrderAmountMinor!: number;

  @Column({ name: 'max_discount_minor', type: 'integer', default: 0 })
  maxDiscountMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'assigned_branch_ids', type: 'jsonb', default: () => `'["all"]'::jsonb` })
  assignedBranchIds!: string[];

  @Column({ name: 'valid_from_date', type: 'date' })
  validFromDate!: string;

  @Column({ name: 'valid_until_date', type: 'date' })
  validUntilDate!: string;

  @Column({ name: 'max_uses', type: 'integer', nullable: true })
  maxUses!: number | null;

  @Column({ name: 'used_count', type: 'integer', default: 0 })
  usedCount!: number;

  @Column({
    name: 'status',
    type: 'enum',
    enum: CouponStatus,
    enumName: 'coupons_status_enum',
    default: CouponStatus.ACTIVE,
  })
  status!: CouponStatus;
}
