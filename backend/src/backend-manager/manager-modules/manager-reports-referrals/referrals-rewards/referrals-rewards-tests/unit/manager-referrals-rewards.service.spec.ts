// RESPONSIBILITY: Behavioral unit tests for referrals-rewards queries, create, claim, invariants & DB error honesty (Rules 39, 41, 103, 106, 109).
// FLOW: Jest -> createReferralsRewardsHarness() -> tests KPIs, list, detail, create, claim, 404/409/500 & cache bump.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  ReferralDuplicatePhoneException,
  ReferralInvalidIdException,
  ReferralNotEligibleForClaimException,
  ReferralNotFoundException,
  ReferralQueryFailedException,
  ReferralReferrerBlacklistedException,
  ReferralReferrerNotFoundException,
  ReferralRewardAlreadyClaimedException,
  ReferralRewardExpiredException,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-exceptions/manager-referrals-rewards.exceptions';
import {
  ReferralRewardStatus,
  ReferralRewardType,
  ReferralStatus,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/referral.entity';
import { createReferralsRewardsHarness } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-tests/harness/referrals-rewards.harness';
import {
  buildSeededReferralEntity,
  buildSeededReferralRow,
  HARNESS_ACTOR_ID,
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_MEMBER_ID,
  HARNESS_REFERRAL_ID,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-tests/harness/referrals-rewards.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: HARNESS_ACTOR_ID,
  role: UserRole.MANAGER,
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

const IDEM_KEY = '99999999-9999-4999-8999-999999999999';

describe('ManagerReferralsRewards', () => {
  it('fetches live KPIs scoped to JWT gymId and branchId and propagates DB errors', async () => {
    const h = await createReferralsRewardsHarness();
    h.readRepo.fetchKpis.mockResolvedValueOnce({
      totalReferrals: 5,
      totalConverted: 2,
      pendingRewards: 1,
      claimedRewards: 1,
      conversionRate: 40,
      totalRewardsPaidOut: 50000,
      currency: 'INR',
    });

    const kpis = await h.queryService.fetchKpis();
    expect(h.readRepo.fetchKpis).toHaveBeenCalledWith(HARNESS_GYM_ID, HARNESS_BRANCH_ID);
    expect(kpis.totalRewardsPaidOut).toBe(50000);
    expect(kpis.currency).toBe('INR');

    h.readRepo.fetchKpis.mockRejectedValueOnce(new Error('PG down'));
    await expect(h.queryService.fetchKpis()).rejects.toThrow(ReferralQueryFailedException);
  });

  it('lists paginated referrals mapping NOT_APPLICABLE to wire N/A and preserves minor units', async () => {
    const h = await createReferralsRewardsHarness();
    h.readRepo.findPaginated.mockResolvedValueOnce({ rows: [buildSeededReferralRow()], total: 1 });

    const res = await h.queryService.findAllReferrals({ page: 1, limit: 10, format: 'json' });
    expect(res.data).toHaveLength(1);
    expect(res.data[0]?.rewardStatus).toBe('N/A');
    expect(res.data[0]?.rewardAmount).toBe(50000);
    expect(res.data[0]?.referrerId).toBe('M001');
    expect(res.meta).toEqual({
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
  });

  it('rejects malformed UUIDs and throws 404 when referral is absent in branch scope', async () => {
    const h = await createReferralsRewardsHarness();
    await expect(h.queryService.findReferralByIdOrThrow('bad-id')).rejects.toThrow(
      ReferralInvalidIdException,
    );
    h.readRepo.findById.mockResolvedValueOnce(null);
    await expect(h.queryService.findReferralByIdOrThrow(HARNESS_REFERRAL_ID)).rejects.toThrow(
      ReferralNotFoundException,
    );
  });

  it('creates referral atomically, rejects missing/blacklisted referrer and duplicate phone 409', async () => {
    const h = await createReferralsRewardsHarness();
    const dto = {
      referrerName: 'Arjun Sharma',
      referrerId: 'M001',
      refereeName: 'Vikram Singh',
      refereePhone: '+91 9876543210',
    };

    h.readRepo.findReferrerMember.mockResolvedValueOnce(null);
    await expect(h.orchestrator.createReferral(ACTOR, dto, IDEM_KEY)).rejects.toThrow(
      ReferralReferrerNotFoundException,
    );

    h.readRepo.findReferrerMember.mockResolvedValueOnce({
      id: HARNESS_MEMBER_ID,
      fullName: 'Arjun Sharma',
      memberCode: 'M001',
      status: 'BLACKLISTED',
    });
    await expect(h.orchestrator.createReferral(ACTOR, dto, IDEM_KEY)).rejects.toThrow(
      ReferralReferrerBlacklistedException,
    );

    h.readRepo.findReferrerMember.mockResolvedValueOnce({
      id: HARNESS_MEMBER_ID,
      fullName: 'Arjun Sharma',
      memberCode: 'M001',
      status: 'ACTIVE',
    });
    h.writeRepo.insertReferral.mockRejectedValueOnce({ code: '23505' });
    await expect(h.orchestrator.createReferral(ACTOR, dto, IDEM_KEY)).rejects.toThrow(
      ReferralDuplicatePhoneException,
    );

    h.readRepo.findReferrerMember.mockResolvedValueOnce({
      id: HARNESS_MEMBER_ID,
      fullName: 'Arjun Sharma',
      memberCode: 'M001',
      status: 'ACTIVE',
    });
    h.writeRepo.insertReferral.mockResolvedValueOnce(HARNESS_REFERRAL_ID);
    h.readRepo.findById.mockResolvedValueOnce(buildSeededReferralRow({ reward_minor: 0 }));

    const res = await h.orchestrator.createReferral(ACTOR, dto, IDEM_KEY);
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(res.body.data.rewardAmount).toBe(0);
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalled();
    expect(h.redisCache.set).toHaveBeenCalled();
  });

  it('enforces claim eligibility, double-claim guard, expiry check, and commits outbox event', async () => {
    const h = await createReferralsRewardsHarness();

    h.writeRepo.lockActiveById.mockResolvedValueOnce(
      buildSeededReferralEntity({ status: ReferralStatus.PENDING, rewardStatus: ReferralRewardStatus.NOT_APPLICABLE }),
    );
    await expect(h.orchestrator.claimReward(ACTOR, HARNESS_REFERRAL_ID, IDEM_KEY)).rejects.toThrow(
      ReferralNotEligibleForClaimException,
    );

    h.writeRepo.lockActiveById.mockResolvedValueOnce(
      buildSeededReferralEntity({ status: ReferralStatus.JOINED, rewardStatus: ReferralRewardStatus.CLAIMED }),
    );
    await expect(h.orchestrator.claimReward(ACTOR, HARNESS_REFERRAL_ID, IDEM_KEY)).rejects.toThrow(
      ReferralRewardAlreadyClaimedException,
    );

    h.writeRepo.lockActiveById.mockResolvedValueOnce(
      buildSeededReferralEntity({
        status: ReferralStatus.JOINED,
        rewardStatus: ReferralRewardStatus.PENDING,
        rewardExpiryDate: '2020-01-01',
      }),
    );
    await expect(h.orchestrator.claimReward(ACTOR, HARNESS_REFERRAL_ID, IDEM_KEY)).rejects.toThrow(
      ReferralRewardExpiredException,
    );

    h.writeRepo.lockActiveById.mockResolvedValueOnce(
      buildSeededReferralEntity({
        status: ReferralStatus.JOINED,
        rewardStatus: ReferralRewardStatus.PENDING,
        rewardType: ReferralRewardType.DISCOUNT,
      }),
    );
    h.writeRepo.claimRewardConditionally.mockResolvedValueOnce(1);
    h.readRepo.findById.mockResolvedValueOnce(
      buildSeededReferralRow({
        status: ReferralStatus.JOINED,
        reward_status: ReferralRewardStatus.CLAIMED,
        reward_type: ReferralRewardType.DISCOUNT,
      }),
    );

    const res = await h.orchestrator.claimReward(ACTOR, HARNESS_REFERRAL_ID, IDEM_KEY);
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(res.body.data.rewardStatus).toBe('CLAIMED');
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalled();
    expect(h.redisCache.set).toHaveBeenCalled();
  });

  it('blocks SPECIFIC-scope blacklisted referrer, blacklisted referee phone, and claimReward for blacklisted referrer (P2-F53 BUG-0402)', async () => {
    const h = await createReferralsRewardsHarness();
    const dto = {
      referrerName: 'Arjun Sharma',
      referrerId: 'M001',
      refereeName: 'Vikram Singh',
      refereePhone: '+91 9876543210',
    };

    h.readRepo.findReferrerMember.mockResolvedValueOnce({
      id: HARNESS_MEMBER_ID,
      fullName: 'Arjun Sharma',
      memberCode: 'M001',
      status: 'ACTIVE',
      isBlacklisted: true,
    });
    await expect(h.orchestrator.createReferral(ACTOR, dto, IDEM_KEY)).rejects.toThrow(
      ReferralReferrerBlacklistedException,
    );

    h.readRepo.findReferrerMember.mockResolvedValueOnce({
      id: HARNESS_MEMBER_ID,
      fullName: 'Arjun Sharma',
      memberCode: 'M001',
      status: 'ACTIVE',
      isBlacklisted: false,
    });
    h.readRepo.isPhoneBlacklistedInBranch.mockResolvedValueOnce(true);
    await expect(h.orchestrator.createReferral(ACTOR, dto, IDEM_KEY)).rejects.toMatchObject({
      status: HttpStatus.CONFLICT,
    });

    h.writeRepo.lockActiveById.mockResolvedValueOnce(
      buildSeededReferralEntity({
        status: ReferralStatus.JOINED,
        rewardStatus: ReferralRewardStatus.PENDING,
      }),
    );
    h.readRepo.isMemberBlacklistedInBranch.mockResolvedValueOnce(true);
    await expect(h.orchestrator.claimReward(ACTOR, HARNESS_REFERRAL_ID, IDEM_KEY)).rejects.toThrow(
      ReferralReferrerBlacklistedException,
    );
  });
});
