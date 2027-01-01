// RESPONSIBILITY: 8-state standalone mock scenario catalog mirroring canonical ApiResponse<T> envelope (Gate 9, Rule 103).
// FLOW: Unit/contract tests & standalone harness -> deterministic ACTIVE/EMPTY/AUTH/VALIDATION/500/TIMEOUT responses.

import { HttpStatus } from '@nestjs/common';

import {
  CHURN_RECOVERY_ERROR_CODES,
  CHURN_RECOVERY_MESSAGES,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-constants/manager-communications-churn-recovery.constants';

import type {
  ChurnedMemberWire,
  ChurnKpiWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-types/manager-communications-churn-recovery.types';

export const CHURN_RECOVERY_SEED_IDS = {
  GYM_ID: '11111111-1111-4111-8111-111111111111',
  BRANCH_ID: '22222222-2222-4222-8222-222222222222',
  OTHER_BRANCH_ID: '22222222-2222-4222-8222-999999999999',
  ACTOR_ID: '33333333-3333-4333-8333-333333333333',
  MEMBER_EXPIRED_ID: '44444444-4444-4444-8444-444444444444',
  MEMBER_NO_EMAIL_ID: '55555555-5555-4555-8555-555555555555',
  OUTREACH_ID: '66666666-6666-4666-8666-666666666666',
  REQUEST_ID: '77777777-7777-4777-8777-777777777777',
  IDEMPOTENCY_KEY: '88888888-8888-4888-8888-888888888888',
} as const;

export const SAMPLE_CHURNED_MEMBER: ChurnedMemberWire = {
  memberId: CHURN_RECOVERY_SEED_IDS.MEMBER_EXPIRED_ID,
  name: 'Ravi Shankar',
  phone: '9876543222',
  email: 'ravi@example.com',
  plan: 'Monthly Premium',
  exitDate: '2026-12-01',
  daysSinceExit: 27,
  reason: 'unknown',
  lastContactedAt: null,
  recovered: false,
  lifetimeValue: 300000,
  lifetimeValueMinor: 300000,
  currency: 'INR',
};

export const SAMPLE_CHURN_KPIS: ChurnKpiWire = {
  totalChurned: 1,
  churnedThisMonth: 1,
  recoveryRate: 0,
  avgDaysSinceExit: 27,
};

export const CHURN_RECOVERY_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: CHURN_RECOVERY_MESSAGES.CHURNED_FETCHED,
      data: [SAMPLE_CHURNED_MEMBER],
      requestId: CHURN_RECOVERY_SEED_IDS.REQUEST_ID,
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: CHURN_RECOVERY_MESSAGES.CHURNED_FETCHED,
      data: [],
      requestId: CHURN_RECOVERY_SEED_IDS.REQUEST_ID,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'Authentication is required to access churn recovery.',
      data: null,
      error: 'Unauthorized',
      errorCode: CHURN_RECOVERY_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: CHURN_RECOVERY_SEED_IDS.REQUEST_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false,
      message: 'Insufficient role permissions for churn recovery.',
      data: null,
      error: 'Forbidden',
      errorCode: 'AUTH.RBAC.FORBIDDEN',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: CHURN_RECOVERY_SEED_IDS.REQUEST_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false,
      message: 'The requested member was not found in this branch.',
      data: null,
      error: 'Not Found',
      errorCode: CHURN_RECOVERY_ERROR_CODES.MEMBER_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
      requestId: CHURN_RECOVERY_SEED_IDS.REQUEST_ID,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false,
      message: 'Subject must be at least 3 characters for email outreach.',
      data: null,
      error: 'Bad Request',
      errorCode: CHURN_RECOVERY_ERROR_CODES.SUBJECT_REQUIRED,
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: CHURN_RECOVERY_SEED_IDS.REQUEST_ID,
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false,
      message: 'Unable to load churn recovery data right now.',
      data: null,
      error: 'Internal Server Error',
      errorCode: CHURN_RECOVERY_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: CHURN_RECOVERY_SEED_IDS.REQUEST_ID,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false,
      message: 'Upstream request timed out while loading churn recovery data.',
      data: null,
      error: 'Gateway Timeout',
      errorCode: 'INFRA.HTTP.TIMEOUT',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: CHURN_RECOVERY_SEED_IDS.REQUEST_ID,
    },
  },
} as const;
