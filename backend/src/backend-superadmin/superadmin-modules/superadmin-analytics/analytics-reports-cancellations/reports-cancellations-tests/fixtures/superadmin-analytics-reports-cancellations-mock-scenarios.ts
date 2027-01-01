// RESPONSIBILITY: Provides deterministic 8-state mock scenarios for offline tests and standalone harness (Rule 113 & Gate 8).
// FLOW: Unit/Contract specs & harness -> SUPERADMIN_CANCELLATIONS_MOCK_SCENARIOS -> never imported in production.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUPERADMIN_CANCELLATIONS_ERROR_CODES,
  SUPERADMIN_CANCELLATIONS_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-constants/superadmin-analytics-reports-cancellations.constants';

import type { CancellationsRecordWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-types/superadmin-analytics-reports-cancellations.types';

/** Deterministic sample cancellation fixture matching CancellationsRecordSchema 1:1. */
export const MOCK_CANCELLATION_RECORD: CancellationsRecordWire = {
  id: '66666666-6666-4666-8666-666666666601',
  gymName: 'Power Gym',
  ownerName: 'Demo Owner',
  plan: 'Enterprise',
  cancelledAt: '2026-12-15',
  reason: 'Budget change',
  mrr: 1500000,
  daysActive: 120,
};

/** Complete 8-state standalone mock scenario matrix required by Gate 8. */
export const SUPERADMIN_CANCELLATIONS_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: SUPERADMIN_CANCELLATIONS_MESSAGES.LOADED,
      data: [MOCK_CANCELLATION_RECORD],
      requestId: 'req-can-active',
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: SUPERADMIN_CANCELLATIONS_MESSAGES.LOADED,
      data: [] as CancellationsRecordWire[],
      requestId: 'req-can-empty',
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      statusCode: HttpStatus.UNAUTHORIZED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_CANCELLATIONS_ERROR_CODES.UNAUTHENTICATED,
      message: 'Authentication required.',
      data: null,
      requestId: 'req-can-unauth',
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
      requestId: 'req-can-forbidden',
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
      requestId: 'req-can-notfound',
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      statusCode: HttpStatus.BAD_REQUEST,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_CANCELLATIONS_ERROR_CODES.INVALID_DATE_RANGE,
      message: 'Invalid or inverted cancellation report date range.',
      data: null,
      validationErrors: [{ field: 'startDate', message: 'startDate must be YYYY-MM-DD' }],
      requestId: 'req-can-validation',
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
      requestId: 'req-can-500',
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
      requestId: 'req-can-timeout',
    },
  },
} as const;
