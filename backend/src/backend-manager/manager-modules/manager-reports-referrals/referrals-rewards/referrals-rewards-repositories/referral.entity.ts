// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.referrals (Rules 0G, 39A, 58, 72, 95).
// FLOW: manager-reports-referrals/referrals-rewards -> ReferralEntity (single owner for TENANT_DB.referrals).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Referral conversion lifecycle statuses (Rule 95 canonical SCREAMING_SNAKE_CASE). */
export enum ReferralStatus {
  PENDING = 'PENDING',
  JOINED = 'JOINED',
  REJECTED = 'REJECTED',
}

/** Referral reward payout statuses (DB NOT_APPLICABLE serializes to wire 'N/A' for FE Zod parity). */
export enum ReferralRewardStatus {
  PENDING = 'PENDING',
  CLAIMED = 'CLAIMED',
  NOT_APPLICABLE = 'NOT_APPLICABLE',
}

/** Referral reward instrument types (Rule 95 canonical SCREAMING_SNAKE_CASE). */
export enum ReferralRewardType {
  CASH = 'CASH',
  DISCOUNT = 'DISCOUNT',
  CREDIT = 'CREDIT',
}

/** Tracks member-to-member referral conversions, minor-unit reward values, and claim audit fields. */
@Entity({ name: 'referrals' })
export class ReferralEntity extends BaseBranchEntity {
  @Column({ name: 'referrer_member_id', type: 'uuid', comment: 'Logical/FK ref to TENANT_DB.members.id.' })
  referrerMemberId!: string;

  @Column({ name: 'source_id', type: 'uuid', nullable: true, comment: 'Optional FK ref to TENANT_DB.referral_sources.id.' })
  sourceId!: string | null;

  @Column({ name: 'referred_name', type: 'varchar', length: 120, comment: 'Name of the referred prospective member.' })
  referredName!: string;

  @Column({ name: 'referee_phone', type: 'varchar', length: 20, default: '', comment: 'Normalized contact phone for the referred lead.' })
  refereePhone!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: ReferralStatus,
    enumName: 'referrals_status_enum',
    default: ReferralStatus.PENDING,
    comment: 'Conversion lifecycle status (PENDING, JOINED, REJECTED).',
  })
  status!: ReferralStatus;

  @Column({
    name: 'reward_status',
    type: 'enum',
    enum: ReferralRewardStatus,
    enumName: 'referrals_reward_status_enum',
    default: ReferralRewardStatus.NOT_APPLICABLE,
    comment: 'Reward eligibility/payout status (PENDING, CLAIMED, NOT_APPLICABLE).',
  })
  rewardStatus!: ReferralRewardStatus;

  @Column({
    name: 'reward_type',
    type: 'enum',
    enum: ReferralRewardType,
    enumName: 'referrals_reward_type_enum',
    default: ReferralRewardType.CASH,
    comment: 'Reward instrument type (CASH, DISCOUNT, CREDIT).',
  })
  rewardType!: ReferralRewardType;

  @Column({ name: 'reward_minor', type: 'integer', default: 0, comment: 'Non-negative reward amount in integer minor units (Rule 109).' })
  rewardMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO-4217 uppercase 3-letter currency code.' })
  currency!: string;

  @Column({ name: 'reward_expiry_date', type: 'date', nullable: true, comment: 'Optional YYYY-MM-DD expiry date for unclaimed rewards.' })
  rewardExpiryDate!: string | null;

  @Column({ name: 'converted_at', type: 'timestamptz', nullable: true, comment: 'UTC timestamp when referred lead joined.' })
  convertedAt!: Date | null;

  @Column({ name: 'plan_joined', type: 'varchar', length: 120, nullable: true, comment: 'Display name of plan enrolled upon conversion.' })
  planJoined!: string | null;

  @Column({ name: 'claimed_at', type: 'timestamptz', nullable: true, comment: 'UTC timestamp when reward was claimed.' })
  claimedAt!: Date | null;

  @Column({ name: 'claimed_by_id', type: 'uuid', nullable: true, comment: 'Actor user UUID who processed the reward claim.' })
  claimedById!: string | null;

  @Column({ name: 'created_by_id', type: 'uuid', nullable: true, comment: 'Actor user UUID who logged the referral.' })
  createdById!: string | null;
}
