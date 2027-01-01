// RESPONSIBILITY: Deterministic 8-state offline mock catalog for billing-usage-meters-dashboard tests (Rule 0G-D / Gate 11).
// FLOW: Unit & Contract tests -> USAGE_METERS_MOCK_SCENARIOS -> verifies exact ApiSuccess / ApiFailure envelope shapes.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_USAGE_METERS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-constants/superadmin-billing-usage-meters-dashboard.constants';

import type { UsageMeterWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-types/superadmin-billing-usage-meters-dashboard.types';

const SAMPLE_METER: UsageMeterWireItem = {
  id: '550e8400-e29b-41d4-a716-446655441401',
  tenantId: '550e8400-e29b-41d4-a716-446655441401',
  tenantName: 'Iron Paradise',
  smsSent: 850,
  smsLimit: 1000,
  whatsappMessagesSent: 400,
  whatsappLimit: 500,
  emailsSent: 5000,
  emailLimit: 10000,
  apiCallsCount: 15000,
  apiCallsLimit: 50000,
  databaseGb: 1.25,
  mediaGb: 5.5,
  storageLimitGb: 10,
  activeMembers: 200,
  totalMembers: 250,
  memberLimit: 500,
  staffCount: 5,
  staffLimit: 10,
  billingCycleEnd: '2026-12-31',
};

/** Standard 8-state offline mock catalog matching ApiSuccess / ApiFailure envelopes strictly. */
export const USAGE_METERS_MOCK_SCENARIOS = {
  success: {
    success: true as const,
    message: 'Usage meters loaded.',
    data: [SAMPLE_METER],
    requestId: '00000000-0000-4000-8000-000000000301',
  },
  empty: {
    success: true as const,
    message: 'Usage meters loaded.',
    data: [] as UsageMeterWireItem[],
    requestId: '00000000-0000-4000-8000-000000000302',
  },
  validationError: {
    success: false as const,
    message: 'from date must not be after to date.',
    data: null,
    error: ERROR_CATEGORIES.VALIDATION_ERROR,
    errorCode: SUPERADMIN_USAGE_METERS_ERROR_CODES.INVALID_DATE_RANGE,
    statusCode: HttpStatus.BAD_REQUEST,
    requestId: '00000000-0000-4000-8000-000000000303',
    validationErrors: [{ field: 'from', message: 'from date must not be after to date.' }],
  },
  unauthorized: {
    success: false as const,
    message: 'Authentication required.',
    data: null,
    error: ERROR_CATEGORIES.UNAUTHORIZED,
    errorCode: SUPERADMIN_USAGE_METERS_ERROR_CODES.UNAUTHENTICATED,
    statusCode: HttpStatus.UNAUTHORIZED,
    requestId: '00000000-0000-4000-8000-000000000304',
  },
  forbidden: {
    success: false as const,
    message: 'Forbidden resource.',
    data: null,
    error: ERROR_CATEGORIES.FORBIDDEN,
    errorCode: 'AUTH.ROLE.FORBIDDEN',
    statusCode: HttpStatus.FORBIDDEN,
    requestId: '00000000-0000-4000-8000-000000000305',
  },
  overflowError: {
    success: false as const,
    message: 'Usage value exceeds supported safe integer bounds.',
    data: null,
    error: ERROR_CATEGORIES.VALIDATION_ERROR,
    errorCode: SUPERADMIN_USAGE_METERS_ERROR_CODES.VALUE_OUT_OF_RANGE,
    statusCode: HttpStatus.BAD_REQUEST,
    requestId: '00000000-0000-4000-8000-000000000306',
  },
  notFound: {
    success: false as const,
    message: 'Resource not found.',
    data: null,
    error: ERROR_CATEGORIES.NOT_FOUND,
    errorCode: 'USAGE_METER.RECORD.NOT_FOUND',
    statusCode: HttpStatus.NOT_FOUND,
    requestId: '00000000-0000-4000-8000-000000000307',
  },
  serverError: {
    success: false as const,
    message: 'Internal server error.',
    data: null,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR',
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    requestId: '00000000-0000-4000-8000-000000000308',
  },
} as const;
