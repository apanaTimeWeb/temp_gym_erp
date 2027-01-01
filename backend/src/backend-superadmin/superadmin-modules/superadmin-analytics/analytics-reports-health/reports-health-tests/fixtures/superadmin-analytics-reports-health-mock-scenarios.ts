// RESPONSIBILITY: Provides deterministic 8-state mock scenarios for offline tests and standalone harness (Rule 113 & Gate 8).
// FLOW: Unit/Contract specs & harness -> SUPERADMIN_HEALTH_MOCK_SCENARIOS -> never imported in production.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUPERADMIN_HEALTH_ERROR_CODES,
  SUPERADMIN_HEALTH_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-constants/superadmin-analytics-reports-health.constants';

import type { TenantHealthScoreWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-types/superadmin-analytics-reports-health.types';

/** Deterministic sample tenant health row matching TenantHealthScoreSchema 1:1. */
export const MOCK_TENANT_HEALTH_ROW: TenantHealthScoreWire = {
  id: '77777777-7777-4777-8777-777777777701',
  gymName: 'Iron Paradise',
  plan: 'Pro Monthly',
  score: 94,
  grade: 'A',
  memberCount: 120,
  lastLogin: '2026-12-22',
  paymentHealth: 'GOOD',
  featureUsage: 80,
  supportTickets: 1,
};

/** Complete 8-state standalone mock scenario matrix required by Gate 8. */
export const SUPERADMIN_HEALTH_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: SUPERADMIN_HEALTH_MESSAGES.LOADED,
      data: [MOCK_TENANT_HEALTH_ROW],
      requestId: 'req-hlt-active',
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: SUPERADMIN_HEALTH_MESSAGES.LOADED,
      data: [] as TenantHealthScoreWire[],
      requestId: 'req-hlt-empty',
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      statusCode: HttpStatus.UNAUTHORIZED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_HEALTH_ERROR_CODES.UNAUTHENTICATED,
      message: 'Authentication required.',
      data: null,
      requestId: 'req-hlt-unauth',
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
      requestId: 'req-hlt-forbidden',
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
      requestId: 'req-hlt-notfound',
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      statusCode: HttpStatus.BAD_REQUEST,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_HEALTH_ERROR_CODES.INVALID_DATE_RANGE,
      message: 'Invalid or inverted tenant health report date range.',
      data: null,
      validationErrors: [{ field: 'startDate', message: 'startDate must be YYYY-MM-DD' }],
      requestId: 'req-hlt-validation',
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
      requestId: 'req-hlt-500',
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
      requestId: 'req-hlt-timeout',
    },
  },
} as const;
