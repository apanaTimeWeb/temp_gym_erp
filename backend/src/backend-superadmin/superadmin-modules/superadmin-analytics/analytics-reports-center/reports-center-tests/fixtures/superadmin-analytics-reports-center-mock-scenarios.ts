// RESPONSIBILITY: Provides deterministic 8-state mock scenarios for offline tests and standalone harness (Rule 113 & Gate 8).
// FLOW: Unit/Contract specs & harness -> SUPERADMIN_REPORTS_CENTER_MOCK_SCENARIOS -> never imported in production.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUPERADMIN_REPORTS_CENTER_ERROR_CODES,
  SUPERADMIN_REPORTS_CENTER_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-constants/superadmin-analytics-reports-center.constants';

import type { RevenueRowWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-types/superadmin-analytics-reports-center.types';

/** Deterministic sample monthly revenue row matching RevenueRowSchema 1:1. */
export const MOCK_REVENUE_REPORT_ROW: RevenueRowWire = {
  month: 'Dec 2026',
  mrr: 24800000,
  newRevenue: 4200000,
  cancelledRevenue: 800000,
  netRevenue: 3400000,
  tenantCount: 118,
};

/** Complete 8-state standalone mock scenario matrix required by Gate 8. */
export const SUPERADMIN_REPORTS_CENTER_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: SUPERADMIN_REPORTS_CENTER_MESSAGES.LOADED,
      data: [MOCK_REVENUE_REPORT_ROW],
      requestId: 'req-rep-active',
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: SUPERADMIN_REPORTS_CENTER_MESSAGES.LOADED,
      data: [] as RevenueRowWire[],
      requestId: 'req-rep-empty',
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      statusCode: HttpStatus.UNAUTHORIZED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_REPORTS_CENTER_ERROR_CODES.UNAUTHENTICATED,
      message: 'Authentication required.',
      data: null,
      requestId: 'req-rep-unauth',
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
      requestId: 'req-rep-forbidden',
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
      requestId: 'req-rep-notfound',
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      statusCode: HttpStatus.BAD_REQUEST,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_REPORTS_CENTER_ERROR_CODES.INVALID_DATE_RANGE,
      message: 'Invalid or inverted revenue report date range.',
      data: null,
      validationErrors: [{ field: 'startDate', message: 'startDate must be YYYY-MM-DD' }],
      requestId: 'req-rep-validation',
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
      requestId: 'req-rep-500',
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
      requestId: 'req-rep-timeout',
    },
  },
} as const;
