// RESPONSIBILITY: Provides canonical 8-state mock scenario catalog for membership-lifecycle tests (Gate 9).
// FLOW: Contract specs / frontend mocks -> MEMBERSHIP_MOCK_SCENARIOS -> deterministic ApiResponse<T> shapes.

import { HttpStatus } from '@nestjs/common';

import type { PlanWire } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-types/manager-membership-lifecycle.types';

const SAMPLE_PLAN: PlanWire = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Gold Monthly',
  tier: 'GOLD',
  price1Month: 300000,
  price3Month: 800000,
  price6Month: 1500000,
  price12Month: 2800000,
  priceCustom: 0,
  joiningFee: 50000,
  taxRate: 18,
  ptSessionsIncluded: 4,
  freezeAllowed: true,
  features: ['Cardio', 'Strength', 'Steam Bath'],
  isActive: true,
  currency: 'INR',
};

/** 8-state mock catalog matching ApiSuccess<T> / ApiFailure canonical envelope. */
export const MEMBERSHIP_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: { success: true, message: 'Plans loaded.', data: { plans: [SAMPLE_PLAN], total: 1 }, requestId: 'req-active' },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: { success: true, message: 'No plans found.', data: { plans: [], total: 0 }, requestId: 'req-empty' },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: { success: false, data: null, statusCode: HttpStatus.UNAUTHORIZED, error: 'Unauthorized', errorCode: 'MEMBERSHIP.AUTH.UNAUTHENTICATED', message: 'Authentication is required.', requestId: 'req-401' },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: { success: false, data: null, statusCode: HttpStatus.FORBIDDEN, error: 'Forbidden', errorCode: 'AUTH.ROLE.FORBIDDEN', message: 'Insufficient role permissions.', requestId: 'req-403' },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: { success: false, data: null, statusCode: HttpStatus.NOT_FOUND, error: 'Not Found', errorCode: 'MEMBERSHIP.PLAN.NOT_FOUND', message: 'The requested membership plan was not found.', requestId: 'req-404' },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false, data: null, statusCode: HttpStatus.BAD_REQUEST, error: 'Bad Request',
      errorCode: 'COMMON.VALIDATION.FAILED', message: 'Validation failed.',
      validationErrors: [{ field: 'price1Month', message: 'price1Month must not be less than 0' }],
      requestId: 'req-400',
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: { success: false, data: null, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, error: 'Internal Server Error', errorCode: 'MEMBERSHIP.LIFECYCLE.QUERY_FAILED', message: 'Unable to load membership plan data right now.', requestId: 'req-500' },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: { success: false, data: null, statusCode: HttpStatus.GATEWAY_TIMEOUT, error: 'Gateway Timeout', errorCode: 'COMMON.REQUEST.TIMEOUT', message: 'Request timed out.', requestId: 'req-504' },
  },
} as const;
