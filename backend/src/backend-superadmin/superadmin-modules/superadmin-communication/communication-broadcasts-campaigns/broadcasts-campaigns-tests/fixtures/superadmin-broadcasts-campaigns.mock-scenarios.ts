// RESPONSIBILITY: Canonical 8-state offline mock scenario catalog for communication-broadcasts-campaigns (Rule 113 & Gate 10).
// FLOW: Contract specs & offline review -> typed ApiResponse envelopes matching live controllers.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_BROADCASTS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.constants';

const SAMPLE_REQ_ID = '00000000-0000-4000-8000-000000001500';

/** Canonical 8-state envelope catalog used by contract tests. */
export const BROADCASTS_MOCK_SCENARIOS = {
  success: {
    success: true,
    message: 'Broadcasts loaded.',
    data: [
      {
        id: '11111111-1111-4111-8111-111111111501',
        title: 'Scheduled Maintenance',
        content: 'Window starts at 02:00 UTC.',
        status: 'SCHEDULED',
        targetGymIds: [],
        scheduledDate: '2026-12-30T02:00:00.000Z',
        sentDate: null,
        totalRecipients: 4,
        deliveredCount: 0,
        failedCount: 0,
        audience: 'ALL_TENANTS',
      },
    ],
    meta: {
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    },
    requestId: SAMPLE_REQ_ID,
  },
  empty: {
    success: true,
    message: 'Broadcasts loaded.',
    data: [],
    meta: {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    },
    requestId: SAMPLE_REQ_ID,
  },
  validationError: {
    success: false,
    message: 'Validation failed.',
    data: null,
    error: ERROR_CATEGORIES.VALIDATION_ERROR,
    errorCode: SUPERADMIN_BROADCASTS_ERROR_CODES.INVALID_PAYLOAD,
    statusCode: HttpStatus.BAD_REQUEST,
    requestId: SAMPLE_REQ_ID,
    validationErrors: [{ field: 'scheduledDate', message: 'scheduledDate is required.' }],
  },
  unauthorized: {
    success: false,
    message: 'Authentication required.',
    data: null,
    error: ERROR_CATEGORIES.UNAUTHORIZED,
    errorCode: SUPERADMIN_BROADCASTS_ERROR_CODES.UNAUTHENTICATED,
    statusCode: HttpStatus.UNAUTHORIZED,
    requestId: SAMPLE_REQ_ID,
  },
  forbidden: {
    success: false,
    message: 'Forbidden resource.',
    data: null,
    error: ERROR_CATEGORIES.FORBIDDEN,
    errorCode: 'AUTH.ROLE.FORBIDDEN',
    statusCode: HttpStatus.FORBIDDEN,
    requestId: SAMPLE_REQ_ID,
  },
  notFound: {
    success: false,
    message: 'Broadcast not found.',
    data: null,
    error: ERROR_CATEGORIES.NOT_FOUND,
    errorCode: SUPERADMIN_BROADCASTS_ERROR_CODES.NOT_FOUND,
    statusCode: HttpStatus.NOT_FOUND,
    requestId: SAMPLE_REQ_ID,
  },
  conflict: {
    success: false,
    message: 'Conflict detected.',
    data: null,
    error: ERROR_CATEGORIES.CONFLICT,
    errorCode: SUPERADMIN_BROADCASTS_ERROR_CODES.CONFLICT,
    statusCode: HttpStatus.CONFLICT,
    requestId: SAMPLE_REQ_ID,
  },
  serverError: {
    success: false,
    message: 'Internal server error.',
    data: null,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: 'SYSTEM.RUNTIME.ERROR',
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    requestId: SAMPLE_REQ_ID,
  },
} as const;
