// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.member_subscriptions (Decision #1 — Rules 0G, 39A, 58, 71, 72, 95).
// FLOW: manager-membership-plans/membership-lifecycle -> MemberSubscriptionEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Canonical lifecycle statuses for member gym subscriptions. */
export enum MemberSubscriptionStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  FROZEN = 'FROZEN',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

/** Authoritative member subscription contract entity (minor units & YYYY-MM-DD tenant dates). */
@Entity({ name: 'member_subscriptions' })
export class MemberSubscriptionEntity extends BaseBranchEntity {
  @Column({ name: 'member_id', type: 'uuid' })
  memberId!: string;

  @Column({ name: 'plan_id', type: 'uuid' })
  planId!: string;

  @Column({ name: 'coupon_id', type: 'uuid', nullable: true })
  couponId!: string | null;

  @Column({ name: 'total_minor', type: 'integer', default: 0 })
  totalMinor!: number;

  @Column({ name: 'paid_minor', type: 'integer', default: 0 })
  paidMinor!: number;

  @Column({ name: 'due_minor', type: 'integer', default: 0 })
  dueMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'start_date', type: 'date' })
  startDate!: string;

  @Column({ name: 'end_date', type: 'date' })
  endDate!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: MemberSubscriptionStatus,
    enumName: 'member_subs_status_enum',
    default: MemberSubscriptionStatus.ACTIVE,
  })
  status!: MemberSubscriptionStatus;
}
