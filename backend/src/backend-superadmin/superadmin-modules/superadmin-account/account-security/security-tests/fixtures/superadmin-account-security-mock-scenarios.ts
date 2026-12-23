// RESPONSIBILITY: 8-state mock scenario catalog for standalone account-security testing (Rule 0A.2 & Gate 8 / Item 32).
// FLOW: Offline harness & QA specs -> SUPERADMIN_ACCOUNT_SECURITY_MOCK_SCENARIOS -> deterministic envelopes.

import { HttpStatus } from '@nestjs/common';

import type { SuperadminSecurityProfileWireData } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-types/superadmin-account-security.types';

const SAMPLE_SECURITY_PROFILE: SuperadminSecurityProfileWireData = {
  id: '550e8400-e29b-41d4-a716-446655440950',
  name: 'Aarav Rao',
  email: 'superadmin@demo.gym',
  phone: '+919876543210',
  timezone: 'Asia/Kolkata',
  language: 'en',
  role: 'SUPERADMIN',
  lastLoginAt: '2026-12-23T09:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  twoFactorEnabled: true,
};

/** Full 8-state scenario catalog mandated by checklist item 32 (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT). */
export const SUPERADMIN_ACCOUNT_SECURITY_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: 'Two-factor authentication enabled',
      data: SAMPLE_SECURITY_PROFILE,
      requestId: '550e8400-e29b-41d4-a716-446655440961',
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: 'Password updated successfully',
      data: null,
      requestId: '550e8400-e29b-41d4-a716-446655440962',
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'Current password is incorrect.',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'SUPERADMIN.SECURITY.INVALID_PASSWORD',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: '550e8400-e29b-41d4-a716-446655440963',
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
      requestId: '550e8400-e29b-41d4-a716-446655440964',
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false,
      message: 'Security settings could not be found for this account.',
      data: null,
      error: 'NOT_FOUND',
      errorCode: 'SUPERADMIN.PROFILE.NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND,
      requestId: '550e8400-e29b-41d4-a716-446655440965',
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
        {
          field: 'newPassword',
          message: 'newPassword must be longer than or equal to 8 characters',
        },
      ],
      requestId: '550e8400-e29b-41d4-a716-446655440966',
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false,
      message: 'An unexpected internal error occurred.',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: '550e8400-e29b-41d4-a716-446655440967',
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false,
      message: 'Request timed out. Please try again.',
      data: null,
      error: 'TIMEOUT',
      errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: '550e8400-e29b-41d4-a716-446655440968',
    },
  },
} as const;
