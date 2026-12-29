// RESPONSIBILITY: Pure row <-> domain <-> wire mappers for referrals-rewards (Rules 34, 95, 109).
// FLOW: ReadRepository -> toReferralDomain() -> toReferralWire() -> ResponseInterceptor.

import { ReferralRewardStatus } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/referral.entity';

import type {
  ReferralDomain,
  ReferralJoinedRow,
  ReferralRewardStatusWire,
  ReferralWire,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-types/manager-referrals-rewards.types';

function toDateOnlyString(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10);
  const str = String(value).trim();
  return str.length >= 10 ? str.slice(0, 10) : str;
}

function toDateObj(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const dt = value instanceof Date ? value : new Date(value);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

/** Translates DB SCREAMING_SNAKE_CASE reward_status enum into frozen FE wire contract (`NOT_APPLICABLE` -> `'N/A'`). */
export function toRewardStatusWire(status: ReferralRewardStatus): ReferralRewardStatusWire {
  return status === ReferralRewardStatus.NOT_APPLICABLE ? 'N/A' : status;
}

/** Converts a joined PostgreSQL row into a framework-free ReferralDomain object. */
export function toReferralDomain(row: ReferralJoinedRow): ReferralDomain {
  return {
    id: row.id,
    gymId: row.gym_id,
    branchId: row.branch_id,
    referrerMemberId: row.referrer_member_id,
    referrerName: row.referrer_name ?? '',
    referrerCode: row.referrer_code ?? row.referrer_member_id,
    sourceId: row.source_id,
    referredName: row.referred_name,
    refereePhone: row.referee_phone,
    status: row.status,
    rewardStatus: row.reward_status,
    rewardType: row.reward_type,
    rewardMinor: Number(row.reward_minor),
    currency: row.currency,
    rewardExpiryDate: toDateOnlyString(row.reward_expiry_date),
    convertedAt: toDateObj(row.converted_at),
    planJoined: row.plan_joined,
    claimedAt: toDateObj(row.claimed_at),
    claimedById: row.claimed_by_id,
    createdById: row.created_by_id,
    createdAt: toDateObj(row.created_at) ?? new Date(0),
    updatedAt: toDateObj(row.updated_at) ?? new Date(0),
  };
}

/** Projects ReferralDomain to the exact FE `ManagerReferral` wire contract (+ ISO-4217 currency). */
export function toReferralWire(domain: ReferralDomain): ReferralWire {
  const conversionDate = toDateOnlyString(domain.convertedAt);
  return {
    id: domain.id,
    referrerName: domain.referrerName,
    referrerId: domain.referrerCode,
    refereeName: domain.referredName,
    refereePhone: domain.refereePhone,
    dateReferred: toDateOnlyString(domain.createdAt) ?? '',
    status: domain.status,
    rewardStatus: toRewardStatusWire(domain.rewardStatus),
    rewardAmount: domain.rewardMinor,
    currency: domain.currency,
    rewardType: domain.rewardType,
    ...(domain.rewardExpiryDate ? { rewardExpiryDate: domain.rewardExpiryDate } : {}),
    ...(conversionDate ? { conversionDate } : {}),
    ...(domain.planJoined ? { planJoined: domain.planJoined } : {}),
  };
}
