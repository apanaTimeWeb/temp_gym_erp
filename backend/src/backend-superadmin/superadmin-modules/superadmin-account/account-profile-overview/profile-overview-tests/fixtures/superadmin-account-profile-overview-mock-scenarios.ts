// RESPONSIBILITY: 8-state mock scenario catalog for standalone account-profile-overview testing (Rule 0A.2 & Gate 8).
// FLOW: Offline harness & QA specs -> SUPERADMIN_ACCOUNT_PROFILE_MOCK_SCENARIOS -> deterministic envelopes.

import { HttpStatus } from '@nestjs/common';

import type { SuperadminAccountProfileWireData } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-types/superadmin-account-profile-overview.types';

const SAMPLE_PROFILE: SuperadminAccountProfileWireData = {
  id: '550e8400-e29b-41d4-a716-446655440910',
  name: 'Aarav Rao',
  email: 'superadmin@demo.gym',
  phone: '+919876543210',
  timezone: 'Asia/Kolkata',
  language: 'en',
  role: 'SUPERADMIN',
  lastLoginAt: '2026-12-23T09:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  twoFactorEnabled: false,
};

/** Standard 8-state mock scenario catalog matching Rule 0A.2 offline contract requirements. */
export const SUPERADMIN_ACCOUNT_PROFILE_MOCK_SCENARIOS = {
  SUCCESS: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: 'Request completed successfully.',
      data: SAMPLE_PROFILE,
      requestId: '550e8400-e29b-41d4-a716-446655440991',
    },
  },
  EMPTY: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false,
      message: 'Superadmin profile could not be found.',
      data: null,
      error: 'NOT_FOUND',
      errorCode: 'SUPERADMIN.PROFILE.NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND,
      requestId: '550e8400-e29b-41d4-a716-446655440992',
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false,
      message: 'Validation failed. Please check the highlighted fields.',
      data: null,
      error: 'VALIDATION_ERROR',
      errorCode: 'VALIDATION.DTO.FAILED',
      statusCode: HttpStatus.BAD_REQUEST,
      validationErrors: [
        { field: 'phone', message: 'phone must contain between 10 and 15 digits' },
      ],
      requestId: '550e8400-e29b-41d4-a716-446655440993',
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'Authentication token is required.',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.TOKEN.MISSING',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: '550e8400-e29b-41d4-a716-446655440994',
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false,
      message: 'Forbidden resource.',
      data: null,
      error: 'FORBIDDEN',
      errorCode: 'AUTH.ROLE.FORBIDDEN',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: '550e8400-e29b-41d4-a716-446655440995',
    },
  },
  CONFLICT: {
    statusCode: HttpStatus.CONFLICT,
    body: {
      success: false,
      message: 'Idempotency-Key was already used with a different request payload.',
      data: null,
      error: 'CONFLICT',
      errorCode: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH',
      statusCode: HttpStatus.CONFLICT,
      requestId: '550e8400-e29b-41d4-a716-446655440996',
    },
  },
  EXPORT_ACCEPTED: {
    statusCode: HttpStatus.ACCEPTED,
    body: {
      success: true,
      message:
        'Export started. You will receive an email with a secure download link within a few minutes.',
      data: null,
      requestId: '550e8400-e29b-41d4-a716-446655440997',
    },
  },
  SERVER_ERROR: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false,
      message: 'An unexpected internal error occurred.',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: '550e8400-e29b-41d4-a716-446655440998',
    },
  },
} as const;
