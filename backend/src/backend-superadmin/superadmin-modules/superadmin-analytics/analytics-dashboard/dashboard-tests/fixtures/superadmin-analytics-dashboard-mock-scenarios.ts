// RESPONSIBILITY: Provides deterministic 8-state mock scenarios for offline tests and standalone harness (Rule 113 & Gate 8).
// FLOW: Unit/Contract specs & harness -> SUPERADMIN_ANALYTICS_MOCK_SCENARIOS -> never imported by production modules.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUPERADMIN_ANALYTICS_ERROR_CODES,
  SUPERADMIN_ANALYTICS_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-constants/superadmin-analytics-dashboard.constants';

import type { AnalyticsApiDataWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-types/superadmin-analytics-dashboard.types';

/** Sample analytics response matching AnalyticsApiDataSchema 1:1. */
export const MOCK_ANALYTICS_SNAPSHOT: AnalyticsApiDataWire = {
  metrics: {
    mrr: 1500000,
    arr: 18000000,
    cancellationRate: 5,
    ltv: 1500000,
    cac: 0,
    currency: 'INR',
    activeTenants: 20,
    arpu: 75000,
    mrrDeltaPercent: 10.5,
    arrDeltaPercent: 10.5,
    cancellationDeltaPercent: -0.5,
  },
  monthly: [{ month: 'Dec 2026', mrr: 1500000, tenantCount: 20, cancelledCount: 1 }],
  planRevenue: [{ plan: 'Pro', revenue: 1500000, tenantCount: 20 }],
};

/** Complete 8-state standalone mock scenario matrix required by Gate 8. */
export const SUPERADMIN_ANALYTICS_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: SUPERADMIN_ANALYTICS_MESSAGES.LOADED,
      data: MOCK_ANALYTICS_SNAPSHOT,
      requestId: 'req-an-active',
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: SUPERADMIN_ANALYTICS_MESSAGES.LOADED,
      data: {
        metrics: {
          mrr: 0,
          arr: 0,
          cancellationRate: 0,
          ltv: 0,
          cac: 0,
          currency: 'INR',
          activeTenants: 0,
          arpu: 0,
          mrrDeltaPercent: 0,
          arrDeltaPercent: 0,
          cancellationDeltaPercent: 0,
        },
        monthly: [],
        planRevenue: [],
      },
      requestId: 'req-an-empty',
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      statusCode: HttpStatus.UNAUTHORIZED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_ANALYTICS_ERROR_CODES.UNAUTHENTICATED,
      message: 'Authentication required.',
      data: null,
      requestId: 'req-an-unauth',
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
      requestId: 'req-an-forbidden',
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
      requestId: 'req-an-notfound',
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      statusCode: HttpStatus.BAD_REQUEST,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_ANALYTICS_ERROR_CODES.INVALID_DATE_RANGE,
      message: 'Invalid or inverted custom analytics date range.',
      data: null,
      validationErrors: [{ field: 'customStart', message: 'customStart must be YYYY-MM-DD' }],
      requestId: 'req-an-validation',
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
      requestId: 'req-an-500',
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
      requestId: 'req-an-timeout',
    },
  },
} as const;
