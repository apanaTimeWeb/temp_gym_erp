// RESPONSIBILITY: Provides deterministic 8-state mock scenarios for offline tests and standalone harness (Rule 113 & Gate 8).
// FLOW: Unit/Contract specs & harness -> SUPERADMIN_AFFILIATES_MOCK_SCENARIOS -> never imported by production modules.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUPERADMIN_AFFILIATES_ERROR_CODES,
  SUPERADMIN_AFFILIATES_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-constants/superadmin-affiliates-management.constants';

import type { AffiliateWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-types/superadmin-affiliates-management.types';

/** Deterministic sample partner fixture matching AffiliateRecordSchema 1:1 (masked bank details only). */
export const MOCK_ACTIVE_AFFILIATE: AffiliateWireItem = {
  id: '22222222-2222-4222-8222-222222222201',
  name: 'Fitness Growth Media',
  email: 'partner@fitnessgrowth.test',
  referralCode: 'FITGROW26',
  totalReferred: 8,
  commissionEarned: 150000,
  currency: 'INR',
  commissionRate: 12.5,
  pendingPayout: 45000,
  bankDetails: '****7890',
  status: 'ACTIVE',
  joinedAt: '2026-01-10T09:00:00.000Z',
  referralCount: 20,
  conversionRate: 40,
};

/** Complete 8-state standalone mock scenario matrix required by Gate 8. */
export const SUPERADMIN_AFFILIATES_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: SUPERADMIN_AFFILIATES_MESSAGES.CREATED,
      data: [MOCK_ACTIVE_AFFILIATE],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId: 'req-aff-active',
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: 'Request completed successfully.',
      data: [] as AffiliateWireItem[],
      meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false },
      requestId: 'req-aff-empty',
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      statusCode: HttpStatus.UNAUTHORIZED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: 'AUTH.TOKEN.MISSING',
      message: 'Authentication required.',
      data: null,
      requestId: 'req-aff-unauth',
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
      requestId: 'req-aff-forbidden',
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false as const,
      statusCode: HttpStatus.NOT_FOUND,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_AFFILIATES_ERROR_CODES.NOT_FOUND,
      message: 'Affiliate partner not found.',
      data: null,
      requestId: 'req-aff-notfound',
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
      validationErrors: [{ field: 'referralCode', message: 'referralCode must be alphanumeric' }],
      requestId: 'req-aff-validation',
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
      requestId: 'req-aff-500',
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
      requestId: 'req-aff-timeout',
    },
  },
} as const;
