// RESPONSIBILITY: Owns authoritative immutable entity for TENANT_DB.coupon_redemptions (Rules 39A, 58, 72, 119).
// FLOW: admin-billing/billing-coupons-management -> CouponRedemptionEntity (zero deleted_at; reversal via reversed_at).

import { Column, Entity } from 'typeorm';

import { BaseImmutableEntity } from '@/core/entities/base-immutable.entity';

/** Immutable audit ledger tracking coupon redemptions (Rule 119). */
@Entity({ name: 'coupon_redemptions' })
export class CouponRedemptionEntity extends BaseImmutableEntity {
  @Column({ name: 'gym_id', type: 'uuid' })
  gymId!: string;

  @Column({ name: 'branch_id', type: 'uuid', nullable: true })
  branchId!: string | null;

  @Column({ name: 'coupon_id', type: 'uuid' })
  couponId!: string;

  @Column({ name: 'member_id', type: 'uuid' })
  memberId!: string;

  @Column({ name: 'payment_id', type: 'uuid', nullable: true })
  paymentId!: string | null;

  @Column({ name: 'discount_minor', type: 'integer' })
  discountMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'reversed_at', type: 'timestamptz', nullable: true })
  reversedAt!: Date | null;
}
