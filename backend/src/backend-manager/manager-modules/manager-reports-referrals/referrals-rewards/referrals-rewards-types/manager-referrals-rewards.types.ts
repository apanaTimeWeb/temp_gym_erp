// RESPONSIBILITY: Pure TypeScript domain, wire, query, and repository row contracts for referrals-rewards (Rules 0H, 82A, 95, 109).
// FLOW: Domain/Repository/Mapper/Service/Controller share local typed interfaces without circular imports.

import type {
  ReferralRewardStatus,
  ReferralRewardType,
  ReferralStatus,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/referral.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Wire enum matching FE `REFERRAL_REWARD_STATUS_VALUES` (`NOT_APPLICABLE` -> `'N/A'`). */
export type ReferralRewardStatusWire = 'PENDING' | 'CLAIMED' | 'N/A';

/** Pure domain model decoupled from TypeORM entity (Rule 34). */
export interface ReferralDomain {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly referrerMemberId: string;
  readonly referrerName: string;
  readonly referrerCode: string;
  readonly sourceId: string | null;
  readonly referredName: string;
  readonly refereePhone: string;
  readonly status: ReferralStatus;
  readonly rewardStatus: ReferralRewardStatus;
  readonly rewardType: ReferralRewardType;
  readonly rewardMinor: number;
  readonly currency: string;
  readonly rewardExpiryDate: string | null;
  readonly convertedAt: Date | null;
  readonly planJoined: string | null;
  readonly claimedAt: Date | null;
  readonly claimedById: string | null;
  readonly createdById: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** Raw row returned by scoped read SQL joining TENANT_DB.members for referrer name/code. */
export interface ReferralJoinedRow {
  id: string;
  gym_id: string;
  branch_id: string;
  referrer_member_id: string;
  referrer_name: string | null;
  referrer_code: string | null;
  source_id: string | null;
  referred_name: string;
  referee_phone: string;
  status: ReferralStatus;
  reward_status: ReferralRewardStatus;
  reward_type: ReferralRewardType;
  reward_minor: number | string;
  currency: string;
  reward_expiry_date: string | Date | null;
  converted_at: Date | string | null;
  plan_joined: string | null;
  claimed_at: Date | string | null;
  claimed_by_id: string | null;
  created_by_id: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

/** Resolved referrer lookup row from TENANT_DB.members (read-only authorized same-DB join). */
export interface ReferrerMemberLookup {
  readonly id: string;
  readonly fullName: string;
  readonly memberCode: string;
  readonly phone?: string | null;
  readonly status: string;
  readonly isBlacklisted?: boolean;
}

/** Wire JSON representation matching FE `managerReferralSchema` 1:1 (+ Rule 109 currency). */
export interface ReferralWire {
  readonly id: string;
  readonly referrerName: string;
  readonly referrerId: string;
  readonly refereeName: string;
  readonly refereePhone: string;
  readonly dateReferred: string;
  readonly status: ReferralStatus;
  readonly rewardStatus: ReferralRewardStatusWire;
  readonly rewardAmount: number;
  readonly currency: string;
  readonly rewardType: ReferralRewardType;
  readonly rewardExpiryDate?: string;
  readonly conversionDate?: string;
  readonly planJoined?: string;
}

/** Wire KPI aggregate representation matching FE `managerReferralsKpiSchema` 1:1 (+ Rule 109 currency). */
export interface ReferralKpisWire {
  readonly totalReferrals: number;
  readonly totalConverted: number;
  readonly pendingRewards: number;
  readonly claimedRewards: number;
  readonly conversionRate: number;
  readonly totalRewardsPaidOut: number;
  readonly currency: string;
}

/** Paginated query result unwrapped by host ResponseInterceptor. */
export interface ReferralListServiceResult {
  readonly data: ReferralWire[];
  readonly meta: PaginationMeta;
}

/** Filter parameters passed to read repository. */
export interface ReferralListFilter {
  readonly gymId: string;
  readonly branchId: string;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly status?: ReferralStatus;
}

/** Input contract for atomic outbox + audit_logs persistence. */
export interface ReferralAuditEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly aggregateId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly eventPayload: Record<string, unknown>;
}
