// RESPONSIBILITY: Deterministic seed builders for referrals-rewards isolated test harness (Rule 0G-B, Gate 8).
// FLOW: Test harness & unit specs -> buildSeededReferralRow() / buildSeededReferralEntity().

import {
  ReferralEntity,
  ReferralRewardStatus,
  ReferralRewardType,
  ReferralStatus,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/referral.entity';

import type { ReferralJoinedRow } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-types/manager-referrals-rewards.types';

export const HARNESS_GYM_ID = '11111111-1111-4111-8111-000000000001';
export const HARNESS_BRANCH_ID = '22222222-2222-4222-8222-000000000002';
export const HARNESS_ACTOR_ID = '33333333-3333-4333-8333-000000000003';
export const HARNESS_MEMBER_ID = '44444444-4444-4444-8444-000000000004';
export const HARNESS_REFERRAL_ID = '55555555-5555-4555-8555-000000000005';
export const HARNESS_SOURCE_ID = '66666666-6666-4666-8666-000000000006';
export const HARNESS_REQUEST_ID = '77777777-7777-4777-8777-000000000007';

/** Builds a joined DB row mimicking ReadRepository output. */
export function buildSeededReferralRow(
  overrides: Partial<ReferralJoinedRow> = {},
): ReferralJoinedRow {
  const now = new Date('2026-12-01T10:00:00.000Z');
  return {
    id: HARNESS_REFERRAL_ID,
    gym_id: HARNESS_GYM_ID,
    branch_id: HARNESS_BRANCH_ID,
    referrer_member_id: HARNESS_MEMBER_ID,
    referrer_name: 'Arjun Sharma',
    referrer_code: 'M001',
    source_id: HARNESS_SOURCE_ID,
    referred_name: 'Vikram Singh',
    referee_phone: '9876543210',
    status: ReferralStatus.PENDING,
    reward_status: ReferralRewardStatus.NOT_APPLICABLE,
    reward_type: ReferralRewardType.CASH,
    reward_minor: 50000,
    currency: 'INR',
    reward_expiry_date: null,
    converted_at: null,
    plan_joined: null,
    claimed_at: null,
    claimed_by_id: null,
    created_by_id: HARNESS_ACTOR_ID,
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

/** Builds a TypeORM ReferralEntity instance mimicking pessimistic-lock output. */
export function buildSeededReferralEntity(
  overrides: Partial<ReferralEntity> = {},
): ReferralEntity {
  const entity = new ReferralEntity();
  entity.id = HARNESS_REFERRAL_ID;
  entity.gymId = HARNESS_GYM_ID;
  entity.branchId = HARNESS_BRANCH_ID;
  entity.referrerMemberId = HARNESS_MEMBER_ID;
  entity.sourceId = HARNESS_SOURCE_ID;
  entity.referredName = 'Vikram Singh';
  entity.refereePhone = '9876543210';
  entity.status = ReferralStatus.JOINED;
  entity.rewardStatus = ReferralRewardStatus.PENDING;
  entity.rewardType = ReferralRewardType.CASH;
  entity.rewardMinor = 50000;
  entity.currency = 'INR';
  entity.rewardExpiryDate = null;
  entity.convertedAt = new Date('2026-12-05T10:00:00.000Z');
  entity.planJoined = 'Gold Quarterly';
  entity.claimedAt = null;
  entity.claimedById = null;
  entity.createdById = HARNESS_ACTOR_ID;
  Object.assign(entity, overrides);
  return entity;
}
