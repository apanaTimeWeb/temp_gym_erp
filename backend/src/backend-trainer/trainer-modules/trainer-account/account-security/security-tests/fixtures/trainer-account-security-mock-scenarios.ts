// RESPONSIBILITY: Canonical 8-state offline mock response catalog for trainer account-security (Rules 28, 82, 101).
// FLOW: Contract specs & standalone harness -> TRAINER_SECURITY_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_SECURITY_ERROR_CODES,
  TRAINER_SECURITY_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-constants/trainer-account-security.constants';

import type { TrainerSecurityPostureWireData } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-types/trainer-account-security.types';
import type { ApiResponse } from '@/core/types/api-response.types';

/** Deterministic requestId shared by offline contract fixtures. */
export const MOCK_SECURITY_REQUEST_ID = '550e8400-e29b-41d4-a716-446655440020';

/** Canonical sample security posture fixture (no secrets or password hashes). */
export const MOCK_TRAINER_SECURITY_POSTURE: TrainerSecurityPostureWireData = {
  id: '22222222-2222-4222-8222-222222222222',
  email: 'trainer@example.com',
  mfaEnabled: false,
  accountActive: true,
  activeSessionCount: 2,
  passwordLastUpdatedAt: '2026-12-28T10:00:00.000Z',
};

/** All 8 mandatory harness states matching canonical ApiResponse<T> envelope. */
export const TRAINER_SECURITY_MOCK_SCENARIOS: Readonly<
  Record<
    | 'ACTIVE'
    | 'EMPTY'
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'NOT_FOUND'
    | 'VALIDATION_ERROR'
    | 'SERVER_500'
    | 'TIMEOUT',
    ApiResponse<TrainerSecurityPostureWireData | null>
  >
> = {
  ACTIVE: {
    success: true,
    message: 'Security posture loaded.',
    data: MOCK_TRAINER_SECURITY_POSTURE,
    requestId: MOCK_SECURITY_REQUEST_ID,
  },
  EMPTY: {
    success: true,
    message: 'No active additional sessions found.',
    data: {
      ...MOCK_TRAINER_SECURITY_POSTURE,
      activeSessionCount: 0,
    },
    requestId: MOCK_SECURITY_REQUEST_ID,
  },
  UNAUTHORIZED: {
    success: false,
    message: TRAINER_SECURITY_MESSAGES.UNAUTHENTICATED,
    data: null,
    error: ERROR_CATEGORIES.UNAUTHORIZED,
    errorCode: TRAINER_SECURITY_ERROR_CODES.UNAUTHENTICATED,
    statusCode: HttpStatus.UNAUTHORIZED,
    requestId: MOCK_SECURITY_REQUEST_ID,
  },
  FORBIDDEN: {
    success: false,
    message: 'Verified tenant gym scope is required.',
    data: null,
    error: ERROR_CATEGORIES.FORBIDDEN,
    errorCode: CORE_ERROR_CODES.TENANT_CONTEXT_MISSING,
    statusCode: HttpStatus.FORBIDDEN,
    requestId: MOCK_SECURITY_REQUEST_ID,
  },
  NOT_FOUND: {
    success: false,
    message: TRAINER_SECURITY_MESSAGES.ACCOUNT_NOT_FOUND,
    data: null,
    error: ERROR_CATEGORIES.NOT_FOUND,
    errorCode: TRAINER_SECURITY_ERROR_CODES.ACCOUNT_NOT_FOUND,
    statusCode: HttpStatus.NOT_FOUND,
    requestId: MOCK_SECURITY_REQUEST_ID,
  },
  VALIDATION_ERROR: {
    success: false,
    message: 'Validation failed.',
    data: null,
    error: ERROR_CATEGORIES.VALIDATION_ERROR,
    errorCode: CORE_ERROR_CODES.VALIDATION_DTO_FAILED,
    statusCode: HttpStatus.BAD_REQUEST,
    requestId: MOCK_SECURITY_REQUEST_ID,
    validationErrors: [
      { field: 'newPassword', message: 'newPassword must be longer than or equal to 8 characters' },
    ],
  },
  SERVER_500: {
    success: false,
    message: 'An unexpected error occurred.',
    data: null,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR,
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    requestId: MOCK_SECURITY_REQUEST_ID,
  },
  TIMEOUT: {
    success: false,
    message: 'The request timed out. Please retry.',
    data: null,
    error: ERROR_CATEGORIES.TIMEOUT,
    errorCode: 'SYSTEM.REQUEST.TIMEOUT',
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    requestId: MOCK_SECURITY_REQUEST_ID,
  },
};
