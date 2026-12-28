// RESPONSIBILITY: Canonical 8-state offline mock response catalog for trainer members directory & profile (Rules 28, 82, 94, 101).
// FLOW: Contract specs & standalone harness -> TRAINER_MEMBERS_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_MEMBERS_ERROR_CODES,
  TRAINER_MEMBERS_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-constants/trainer-members-directory-and-profile.constants';

import type { TrainerMembersListWireData } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-types/trainer-members-directory-and-profile.types';
import type { ApiResponse } from '@/core/types/api-response.types';

export const MOCK_MEMBERS_REQUEST_ID = '550e8400-e29b-41d4-a716-446655440040';

export const MOCK_TRAINER_MEMBERS_LIST: TrainerMembersListWireData = {
  members: [
    {
      id: '77777777-7777-4777-8777-777777777771',
      name: 'Rohan Sharma',
      email: 'rohan@example.com',
      phone: '+919876543210',
      gender: 'MALE',
      branch: 'Main Branch',
      planId: '88888888-8888-4888-8888-888888888881',
      plan: { id: '88888888-8888-4888-8888-888888888881', name: 'Gold Annual', tier: 'GOLD' },
      billingCycle: 'YEARLY',
      status: 'ACTIVE',
      joinDate: '2026-01-15',
      expiryDate: '2027-01-15',
      createdAt: '2026-01-15T06:00:00.000Z',
      isPT: true,
      membershipNumber: 'MEM-001',
      isBlacklisted: false,
    },
  ],
  total: 1,
  page: 1,
  limit: 50,
};

export const TRAINER_MEMBERS_MOCK_SCENARIOS: Readonly<
  Record<
    | 'ACTIVE'
    | 'EMPTY'
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'NOT_FOUND'
    | 'VALIDATION_ERROR'
    | 'SERVER_500'
    | 'TIMEOUT',
    ApiResponse<TrainerMembersListWireData | null>
  >
> = {
  ACTIVE: {
    success: true,
    message: TRAINER_MEMBERS_MESSAGES.LIST_LOADED,
    data: MOCK_TRAINER_MEMBERS_LIST,
    meta: { total: 1, page: 1, limit: 50, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    requestId: MOCK_MEMBERS_REQUEST_ID,
  },
  EMPTY: {
    success: true,
    message: TRAINER_MEMBERS_MESSAGES.LIST_LOADED,
    data: { members: [], total: 0, page: 1, limit: 50 },
    meta: { total: 0, page: 1, limit: 50, totalPages: 0, hasNextPage: false, hasPrevPage: false },
    requestId: MOCK_MEMBERS_REQUEST_ID,
  },
  UNAUTHORIZED: {
    success: false,
    message: TRAINER_MEMBERS_MESSAGES.UNAUTHENTICATED,
    data: null,
    error: ERROR_CATEGORIES.UNAUTHORIZED,
    errorCode: TRAINER_MEMBERS_ERROR_CODES.UNAUTHENTICATED,
    statusCode: HttpStatus.UNAUTHORIZED,
    requestId: MOCK_MEMBERS_REQUEST_ID,
  },
  FORBIDDEN: {
    success: false,
    message: 'Verified tenant gym scope is required.',
    data: null,
    error: ERROR_CATEGORIES.FORBIDDEN,
    errorCode: CORE_ERROR_CODES.TENANT_CONTEXT_MISSING,
    statusCode: HttpStatus.FORBIDDEN,
    requestId: MOCK_MEMBERS_REQUEST_ID,
  },
  NOT_FOUND: {
    success: false,
    message: TRAINER_MEMBERS_MESSAGES.MEMBER_NOT_FOUND,
    data: null,
    error: ERROR_CATEGORIES.NOT_FOUND,
    errorCode: TRAINER_MEMBERS_ERROR_CODES.MEMBER_NOT_FOUND,
    statusCode: HttpStatus.NOT_FOUND,
    requestId: MOCK_MEMBERS_REQUEST_ID,
  },
  VALIDATION_ERROR: {
    success: false,
    message: 'Validation failed.',
    data: null,
    error: ERROR_CATEGORIES.VALIDATION_ERROR,
    errorCode: CORE_ERROR_CODES.VALIDATION_DTO_FAILED,
    statusCode: HttpStatus.BAD_REQUEST,
    requestId: MOCK_MEMBERS_REQUEST_ID,
    validationErrors: [{ field: 'limit', message: 'limit must not be greater than 100' }],
  },
  SERVER_500: {
    success: false,
    message: 'An unexpected error occurred.',
    data: null,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR,
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    requestId: MOCK_MEMBERS_REQUEST_ID,
  },
  TIMEOUT: {
    success: false,
    message: 'The request timed out. Please retry.',
    data: null,
    error: ERROR_CATEGORIES.TIMEOUT,
    errorCode: 'SYSTEM.REQUEST.TIMEOUT',
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    requestId: MOCK_MEMBERS_REQUEST_ID,
  },
};
