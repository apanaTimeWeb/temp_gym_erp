// RESPONSIBILITY: Contract tests for RAG masking, 8-state scenarios, enum mapping, and pure domain math (Rules 95, 109, 117).
// FLOW: Jest -> asserts offline invariants without requiring live PostgreSQL or Redis.

import {
  computeConversionRate,
  escapeIlikePattern,
  maskPhoneForSafeOutput,
  normalizeRefereePhone,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-domain/manager-referrals-rewards.domain';
import {
  mapReferralDetailToRag,
  mapReferralKpisToRag,
  mapReferralsListToRag,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-mappers/manager-referrals-rewards-rag.mapper';
import {
  toReferralDomain,
  toReferralWire,
  toRewardStatusWire,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-mappers/manager-referrals-rewards.mapper';
import { ReferralRewardStatus } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/referral.entity';
import { REFERRAL_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-tests/fixtures/manager-referrals-rewards-mock-scenarios';
import { buildSeededReferralRow } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-tests/harness/referrals-rewards.seed';

describe('ManagerReferralsRewards Contracts', () => {
  it('exposes all 8 canonical mock scenarios', () => {
    expect(Object.keys(REFERRAL_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
  });

  it('normalizes phone inputs and masks phone numbers inside RAG markdown outputs', () => {
    expect(normalizeRefereePhone('+91 98765-43210')).toBe('9876543210');
    expect(maskPhoneForSafeOutput('9876543210')).toBe('98****3210');

    const wire = toReferralWire(toReferralDomain(buildSeededReferralRow()));
    const listMd = mapReferralsListToRag([wire]);
    const detailMd = mapReferralDetailToRag(wire);
    expect(listMd).toContain('98****3210');
    expect(listMd).not.toContain('9876543210');
    expect(detailMd).toContain('98****3210');
    expect(detailMd).not.toContain('9876543210');
  });

  it('renders KPI RAG markdown and clamps conversion rates accurately', () => {
    expect(computeConversionRate(0, 0)).toBe(0);
    expect(computeConversionRate(2, 5)).toBe(40);
    expect(computeConversionRate(1, 3)).toBe(33.3);
    expect(computeConversionRate(10, 5)).toBe(100);

    const md = mapReferralKpisToRag({
      totalReferrals: 5,
      totalConverted: 2,
      pendingRewards: 1,
      claimedRewards: 1,
      conversionRate: 40,
      totalRewardsPaidOut: 50000,
      currency: 'INR',
    });
    expect(md).toContain('Conversion Rate: 40%');
    expect(md).toContain('50000');
  });

  it('translates DB NOT_APPLICABLE reward_status to FE wire N/A without losing other labels', () => {
    expect(toRewardStatusWire(ReferralRewardStatus.NOT_APPLICABLE)).toBe('N/A');
    expect(toRewardStatusWire(ReferralRewardStatus.PENDING)).toBe('PENDING');
    expect(toRewardStatusWire(ReferralRewardStatus.CLAIMED)).toBe('CLAIMED');
  });

  it('escapes ILIKE wildcards and guards invalid Date objects inside referral mappers', () => {
    expect(escapeIlikePattern('100%_bonus\\test')).toBe('100\\%\\_bonus\\\\test');
    const domain = toReferralDomain(
      buildSeededReferralRow({
        reward_expiry_date: new Date('invalid') as unknown as string,
        converted_at: new Date('invalid'),
        created_at: new Date('invalid'),
        updated_at: new Date('invalid'),
      }),
    );
    expect(domain.rewardExpiryDate).toBeNull();
    expect(domain.convertedAt).toBeNull();
    expect(toReferralWire(domain).dateReferred).toBeDefined();
  });
});
