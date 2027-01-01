// RESPONSIBILITY: Owns authoritative TypeORM entity for immutable MASTER_DB.platform_saas_coupon_redemptions (Rules 29, 39A, 58, 72).
// FLOW: billing-coupons-management -> PlatformSaasCouponRedemptionEntity -> MASTER_DB.platform_saas_coupon_redemptions.

import { Column, Entity } from 'typeorm';

import { BaseImmutableEntity } from '@/core/entities/base-immutable.entity';

/** Immutable append-only redemption history linked to platform_saas_coupons (BIGINT minor units). */
@Entity({ name: 'platform_saas_coupon_redemptions' })
export class PlatformSaasCouponRedemptionEntity extends BaseImmutableEntity {
  @Column({ name: 'coupon_id', type: 'uuid' })
  couponId!: string;

  @Column({ name: 'gym_id', type: 'uuid' })
  gymId!: string;

  @Column({ name: 'plan_id', type: 'uuid', nullable: true })
  planId!: string | null;

  @Column({ name: 'discount_applied_minor', type: 'bigint', default: 0 })
  discountAppliedMinor!: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'redeemed_at', type: 'timestamptz', default: () => 'now()' })
  redeemedAt!: Date;
}
