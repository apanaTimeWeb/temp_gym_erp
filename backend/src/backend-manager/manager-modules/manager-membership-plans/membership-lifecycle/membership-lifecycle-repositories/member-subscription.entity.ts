// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.member_subscriptions (Rules 0G, 39A, 39B, 58, 71, 95, 109).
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

/** Authoritative member subscription contract entity (integer minor units & YYYY-MM-DD tenant dates). */
@Entity({ name: 'member_subscriptions' })
export class MemberSubscriptionEntity extends BaseBranchEntity {
  @Column({ name: 'member_id', type: 'uuid', comment: 'Same-DB FK to TENANT_DB.members(id).' })
  memberId!: string;

  @Column({ name: 'plan_id', type: 'uuid', comment: 'Same-DB FK to TENANT_DB.membership_plans(id).' })
  planId!: string;

  @Column({ name: 'coupon_id', type: 'uuid', nullable: true, comment: 'Optional same-DB FK to TENANT_DB.coupons(id).' })
  couponId!: string | null;

  @Column({ name: 'total_minor', type: 'integer', default: 0, comment: 'Authoritative contract total in integer minor units (Rule 109).' })
  totalMinor!: number;

  @Column({ name: 'paid_minor', type: 'integer', default: 0, comment: 'Settled amount in integer minor units (Rule 109).' })
  paidMinor!: number;

  @Column({ name: 'due_minor', type: 'integer', default: 0, comment: 'Remaining balance due in integer minor units (Rule 109).' })
  dueMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO-4217 uppercase currency code.' })
  currency!: string;

  @Column({ name: 'start_date', type: 'date', comment: 'Inclusive subscription start date (YYYY-MM-DD).' })
  startDate!: string;

  @Column({ name: 'end_date', type: 'date', comment: 'Inclusive subscription expiry date (YYYY-MM-DD).' })
  endDate!: string;

  @Column({ name: 'freeze_from', type: 'date', nullable: true, comment: 'Optional active freeze start date (YYYY-MM-DD).' })
  freezeFrom!: string | null;

  @Column({ name: 'freeze_until', type: 'date', nullable: true, comment: 'Optional active freeze end date (YYYY-MM-DD).' })
  freezeUntil!: string | null;

  @Column({ name: 'actor_id', type: 'uuid', nullable: true, comment: 'Logical actor UUID from MASTER_DB JWT (no cross-DB FK, Rule 39B).' })
  actorId!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: MemberSubscriptionStatus,
    enumName: 'member_subs_status_enum',
    default: MemberSubscriptionStatus.ACTIVE,
    comment: 'Current subscription lifecycle status.',
  })
  status!: MemberSubscriptionStatus;
}
