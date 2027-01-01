// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_saas_coupons (Rules 39A, 58, 72, 95).
// FLOW: billing-coupons-management -> PlatformSaasCouponEntity -> MASTER_DB.platform_saas_coupons.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Discount calculation modes for platform SaaS promo coupons. */
export enum SaasCouponDiscountType {
  FLAT = 'FLAT',
  PERCENT = 'PERCENT',
}

/** Operational lifecycle states for platform SaaS promo coupons. */
export enum SaasCouponStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  DISABLED = 'DISABLED',
}

/** Platform SaaS promotional coupon registry with usage bounds checks. */
@Entity({ name: 'platform_saas_coupons' })
export class PlatformSaasCouponEntity extends BaseMasterEntity {
  @Column({ name: 'code', type: 'varchar', length: 40 })
  code!: string;

  @Column({
    name: 'discount_type',
    type: 'enum',
    enum: SaasCouponDiscountType,
    enumName: 'plat_saas_cpn_type_enum',
  })
  discountType!: SaasCouponDiscountType;

  @Column({ name: 'discount_value_minor', type: 'integer', default: 0 })
  discountValueMinor!: number;

  @Column({ name: 'discount_percent', type: 'integer', default: 0 })
  discountPercent!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'valid_from', type: 'timestamptz' })
  validFrom!: Date;

  @Column({ name: 'valid_until', type: 'timestamptz' })
  validUntil!: Date;

  @Column({ name: 'max_uses', type: 'integer', nullable: true })
  maxUses!: number | null;

  @Column({ name: 'used_count', type: 'integer', default: 0 })
  usedCount!: number;

  @Column({
    name: 'status',
    type: 'enum',
    enum: SaasCouponStatus,
    enumName: 'plat_saas_cpn_status_enum',
    default: SaasCouponStatus.ACTIVE,
  })
  status!: SaasCouponStatus;
}
