// RESPONSIBILITY: Canonical 8-state mock scenario catalog for profile-and-security harness & tests (Gate 8).
// FLOW: Unit tests / standalone harness -> validates all 8 canonical ApiResponse states.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import type { ManagerProfileWireData } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-types/manager-profile-and-security.types';

/** Deterministic synthetic UUIDs used solely in unit tests and read-only harness helpers. */
export const PROFILE_SECURITY_SEED_IDS = {
  USER_ID: '11111111-1111-4111-8111-111111111101',
  GYM_ID: '22222222-2222-4222-8222-222222222201',
  BRANCH_ID: '33333333-3333-4333-8333-333333333301',
  SESSION_ID: '44444444-4444-4444-8444-444444444401',
  REQUEST_ID: '55555555-5555-4555-8555-555555555501',
  IDEMPOTENCY_KEY: '66666666-6666-4666-8666-666666666601',
} as const;

export const SAMPLE_MANAGER_PROFILE: ManagerProfileWireData = {
  id: PROFILE_SECURITY_SEED_IDS.USER_ID,
  name: 'Vikram Singh',
  email: 'vikram.manager@gym.com',
  phone: '+919876543210',
  role: UserRole.MANAGER,
  branchName: 'Koregaon Park Branch',
  joinedAt: '2023-01-15T10:00:00.000Z',
  avatarInitial: 'V',
};

/** All 8 canonical API mock states required by Freeze Gate 9. */
export const PROFILE_SECURITY_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: 'Profile fetched successfully.',
    data: SAMPLE_MANAGER_PROFILE,
    requestId: PROFILE_SECURITY_SEED_IDS.REQUEST_ID,
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: 'Profile fetched successfully.',
    data: { ...SAMPLE_MANAGER_PROFILE, phone: '', branchName: '' },
    requestId: PROFILE_SECURITY_SEED_IDS.REQUEST_ID,
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    message: 'Authentication is required.',
    error: 'UNAUTHORIZED',
    errorCode: 'PROFILE.AUTH.UNAUTHENTICATED',
    data: null,
    requestId: PROFILE_SECURITY_SEED_IDS.REQUEST_ID,
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    success: false,
    message: 'Manager role is required.',
    error: 'FORBIDDEN',
    errorCode: 'AUTH.ROLE.FORBIDDEN',
    data: null,
    requestId: PROFILE_SECURITY_SEED_IDS.REQUEST_ID,
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    success: false,
    message: 'Manager profile account was not found.',
    error: 'NOT_FOUND',
    errorCode: 'PROFILE.ACCOUNT.NOT_FOUND',
    data: null,
    requestId: PROFILE_SECURITY_SEED_IDS.REQUEST_ID,
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    message: 'New password and confirmation do not match.',
    error: 'VALIDATION_ERROR',
    errorCode: 'PROFILE.PASSWORD.MISMATCH',
    data: null,
    requestId: PROFILE_SECURITY_SEED_IDS.REQUEST_ID,
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    message: 'Unable to load manager profile right now.',
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'PROFILE.QUERY.FAILED',
    data: null,
    requestId: PROFILE_SECURITY_SEED_IDS.REQUEST_ID,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    message: 'Request timed out while loading profile.',
    error: 'TIMEOUT',
    errorCode: 'CORE.REQUEST.TIMEOUT',
    data: null,
    requestId: PROFILE_SECURITY_SEED_IDS.REQUEST_ID,
  },
} as const;
