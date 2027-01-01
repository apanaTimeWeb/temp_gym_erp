// RESPONSIBILITY: Provides deterministic 8-state mock scenarios for offline tests and standalone harness (Rule 113 & Gate 8).
// FLOW: Unit/Contract specs & harness -> SUPERADMIN_PAYOUT_HISTORY_MOCK_SCENARIOS -> never imported by production modules.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUPERADMIN_PAYOUT_HISTORY_ERROR_CODES,
  SUPERADMIN_PAYOUT_HISTORY_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-constants/superadmin-affiliates-payout-history.constants';

import type { AffiliatePayoutWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-types/superadmin-affiliates-payout-history.types';

/** Deterministic sample payout fixture matching AffiliatePayoutRecordSchema 1:1. */
export const MOCK_COMPLETED_PAYOUT: AffiliatePayoutWireItem = {
  id: '55555555-5555-4555-8555-555555555501',
  affiliateId: '22222222-2222-4222-8222-222222222201',
  affiliateName: 'Fitness Growth Media',
  amount: 500000,
  currency: 'INR',
  method: 'BANK_TRANSFER',
  referenceId: 'PAY-20261223-ABCD1234',
  status: 'COMPLETED',
  paidAt: '2026-12-23T10:00:00.000Z',
};

/** Complete 8-state standalone mock scenario matrix required by Gate 8. */
export const SUPERADMIN_PAYOUT_HISTORY_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: SUPERADMIN_PAYOUT_HISTORY_MESSAGES.LOADED,
      data: [MOCK_COMPLETED_PAYOUT],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId: 'req-pay-active',
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: SUPERADMIN_PAYOUT_HISTORY_MESSAGES.LOADED,
      data: [] as AffiliatePayoutWireItem[],
      meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false },
      requestId: 'req-pay-empty',
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      statusCode: HttpStatus.UNAUTHORIZED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_PAYOUT_HISTORY_ERROR_CODES.UNAUTHENTICATED,
      message: 'Authentication required.',
      data: null,
      requestId: 'req-pay-unauth',
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false as const,
      statusCode: HttpStatus.FORBIDDEN,
      error: ERROR_CATEGORIES.FORBIDDEN,
      errorCode: 'AUTH.ROLE.FORBIDDEN',
      message: 'Access denied for this role.',
      data: null,
      requestId: 'req-pay-forbidden',
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false as const,
      statusCode: HttpStatus.NOT_FOUND,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: 'SYSTEM.RESOURCE.NOT_FOUND',
      message: 'Resource not found.',
      data: null,
      requestId: 'req-pay-notfound',
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      statusCode: HttpStatus.BAD_REQUEST,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: 'VALIDATION.PAYLOAD.INVALID',
      message: 'Validation failed.',
      data: null,
      validationErrors: [{ field: 'limit', message: 'limit must not be greater than 100' }],
      requestId: 'req-pay-validation',
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false as const,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: 'SYSTEM.INTERNAL.ERROR',
      message: 'An unexpected error occurred.',
      data: null,
      requestId: 'req-pay-500',
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false as const,
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      error: ERROR_CATEGORIES.TIMEOUT,
      errorCode: 'SYSTEM.UPSTREAM.TIMEOUT',
      message: 'The request timed out.',
      data: null,
      requestId: 'req-pay-timeout',
    },
  },
} as const;
