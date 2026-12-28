// RESPONSIBILITY: Canonical 8-state mock scenario catalog for members-directory (Gate 8).
// FLOW: Unit tests / standalone harness -> validates all 8 canonical ApiResponse states.

import { HttpStatus } from '@nestjs/common';

import type { MemberWireData } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types';

/** Deterministic synthetic UUIDs for unit tests and read-only harness helpers. */
export const MEMBERS_DIR_SEED_IDS = {
  MEMBER_ID: '11111111-1111-4111-8111-111111112601',
  PLAN_ID: '22222222-2222-4222-8222-222222222601',
  DIET_ID: '33333333-3333-4333-8333-333333332601',
  WORKOUT_ID: '44444444-4444-4444-8444-444444442601',
  GYM_ID: '55555555-5555-4555-8555-555555552601',
  BRANCH_ID: '66666666-6666-4666-8666-666666662601',
  USER_ID: '77777777-7777-4777-8777-777777772601',
  SESSION_ID: '88888888-8888-4888-8888-888888882601',
  REQUEST_ID: '99999999-9999-4999-8999-999999992601',
  IDEMPOTENCY_KEY: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaa2601',
} as const;

export const SAMPLE_MEMBER_WIRE: MemberWireData = {
  id: MEMBERS_DIR_SEED_IDS.MEMBER_ID,
  name: 'Rohan Kulkarni',
  email: 'rohan.kulkarni@gym.com',
  phone: '+919876543210',
  gender: 'MALE',
  branch: 'Koregaon Park Branch',
  planId: MEMBERS_DIR_SEED_IDS.PLAN_ID,
  billingCycle: 'MONTHLY',
  status: 'ACTIVE',
  joinDate: '2026-12-01',
  expiryDate: '2026-12-31',
  paidAmount: 300000,
  pendingAmount: 0,
  createdAt: '2026-12-01T08:00:00.000Z',
  membershipNumber: 'MEM-0001',
};

/** All 8 canonical API mock states required by Freeze Gate 9. */
export const MEMBERS_DIR_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: 'Members fetched successfully.',
    data: { members: [SAMPLE_MEMBER_WIRE], total: 1, page: 1, limit: 10 },
    requestId: MEMBERS_DIR_SEED_IDS.REQUEST_ID,
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: 'Members fetched successfully.',
    data: { members: [], total: 0, page: 1, limit: 10 },
    requestId: MEMBERS_DIR_SEED_IDS.REQUEST_ID,
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    message: 'Authentication is required.',
    error: 'UNAUTHORIZED',
    errorCode: 'MEMBERS.AUTH.UNAUTHENTICATED',
    data: null,
    requestId: MEMBERS_DIR_SEED_IDS.REQUEST_ID,
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    success: false,
    message: 'Manager role is required.',
    error: 'FORBIDDEN',
    errorCode: 'AUTH.ROLE.FORBIDDEN',
    data: null,
    requestId: MEMBERS_DIR_SEED_IDS.REQUEST_ID,
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    success: false,
    message: 'Member was not found.',
    error: 'NOT_FOUND',
    errorCode: 'MEMBERS.MEMBER.NOT_FOUND',
    data: null,
    requestId: MEMBERS_DIR_SEED_IDS.REQUEST_ID,
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    message: 'expiryFrom must not be after expiryTo.',
    error: 'VALIDATION_ERROR',
    errorCode: 'MEMBERS.FILTER.INVALID_DATE_RANGE',
    data: null,
    requestId: MEMBERS_DIR_SEED_IDS.REQUEST_ID,
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    message: 'Unable to load member data right now.',
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MEMBERS.QUERY.FAILED',
    data: null,
    requestId: MEMBERS_DIR_SEED_IDS.REQUEST_ID,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    message: 'Request timed out while loading members.',
    error: 'TIMEOUT',
    errorCode: 'CORE.REQUEST.TIMEOUT',
    data: null,
    requestId: MEMBERS_DIR_SEED_IDS.REQUEST_ID,
  },
} as const;
