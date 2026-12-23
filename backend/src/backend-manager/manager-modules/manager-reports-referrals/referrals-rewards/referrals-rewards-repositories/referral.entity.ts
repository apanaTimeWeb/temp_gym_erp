// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.referrals (Rules 0G, 39A, 58, 72).
// FLOW: manager-reports-referrals/referrals-rewards -> ReferralEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Tracks member-to-member referral conversions and minor-unit reward values. */
@Entity({ name: 'referrals' })
export class ReferralEntity extends BaseBranchEntity {
  @Column({ name: 'referrer_member_id', type: 'uuid' })
  referrerMemberId!: string;

  @Column({ name: 'source_id', type: 'uuid', nullable: true })
  sourceId!: string | null;

  @Column({ name: 'referred_name', type: 'varchar', length: 120 })
  referredName!: string;

  @Column({ name: 'reward_minor', type: 'integer', default: 0 })
  rewardMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'converted_at', type: 'timestamptz', nullable: true })
  convertedAt!: Date | null;
}
