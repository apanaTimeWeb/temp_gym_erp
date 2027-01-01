// RESPONSIBILITY: 8-state canonical mock scenario catalog for referrals-rewards tests (Rule 112, Gate 9).
// FLOW: Unit tests & standalone harness -> REFERRAL_MOCK_SCENARIOS (never imported by production runtime).

import { HttpStatus } from '@nestjs/common';

import { REFERRAL_ERROR_CODES } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-constants/manager-referrals-rewards.constants';
import {
  ReferralRewardType,
  ReferralStatus,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/referral.entity';

import type { ReferralWire } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-types/manager-referrals-rewards.types';

export type ReferralMockScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

const SAMPLE_REFERRAL: ReferralWire = {
  id: '11111111-1111-4111-8111-111111111111',
  referrerName: 'Arjun Sharma',
  referrerId: 'M001',
  refereeName: 'Vikram Singh',
  refereePhone: '9876543210',
  dateReferred: '2026-12-01',
  status: ReferralStatus.JOINED,
  rewardStatus: 'PENDING',
  rewardAmount: 50000,
  currency: 'INR',
  rewardType: ReferralRewardType.CASH,
  conversionDate: '2026-12-05',
  planJoined: 'Gold Quarterly',
};

/** 8-state mock response envelope catalog matching ApiResponse<T>. */
export const REFERRAL_MOCK_SCENARIOS: Record<
  ReferralMockScenarioKey,
  { statusCode: HttpStatus; success: boolean; errorCode?: string; data: ReferralWire[] | null }
> = {
  ACTIVE: { statusCode: HttpStatus.OK, success: true, data: [SAMPLE_REFERRAL] },
  EMPTY: { statusCode: HttpStatus.OK, success: true, data: [] },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    errorCode: REFERRAL_ERROR_CODES.UNAUTHENTICATED,
    data: null,
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    success: false,
    errorCode: 'AUTH.ROLE.FORBIDDEN',
    data: null,
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    success: false,
    errorCode: REFERRAL_ERROR_CODES.NOT_FOUND,
    data: null,
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    errorCode: REFERRAL_ERROR_CODES.INVALID_ID,
    data: null,
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    errorCode: REFERRAL_ERROR_CODES.QUERY_FAILED,
    data: null,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    errorCode: 'SYSTEM.REQUEST.TIMEOUT',
    data: null,
  },
};
