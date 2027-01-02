// RESPONSIBILITY: Provides 8-state canonical mock fixture catalog for member-account/account-overview (Rule 27 & Gate 9).
// FLOW: Consumed exclusively by local unit tests and standalone harness — NEVER imported in production code.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  MEMBER_ACCOUNT_OVERVIEW_ERROR_CODES,
  MEMBER_ACCOUNT_OVERVIEW_MESSAGES,
} from '@/backend-member/member-modules/member-account/account-overview/account-overview-constants/member-account-overview.constants';

import type { MemberIdentityRow } from '@/backend-member/member-modules/member-account/account-overview/account-overview-types/member-account-overview.types';

export const FIXTURE_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const FIXTURE_BRANCH_ID = '22222222-2222-4222-8222-222222222222';
export const FIXTURE_USER_ID = '33333333-3333-4333-8333-333333333333';
export const FIXTURE_MEMBER_ID = '44444444-4444-4444-8444-444444444444';
export const FIXTURE_REQUEST_ID = '55555555-5555-4555-8555-555555555555';

export const FIXTURE_MEMBER_ROW: MemberIdentityRow = {
  id: FIXTURE_MEMBER_ID,
  branch_id: FIXTURE_BRANCH_ID,
  member_code: 'MEM-001',
  full_name: 'Aarav Sharma',
  email: 'aarav.sharma@smartgym360.test',
  phone: '+919876543210',
  status: 'ACTIVE',
  joined_date: '2026-01-10',
  address: '101 MG Road',
  blood_group: 'O+',
  emergency_contact_name: 'Priya Sharma',
  emergency_contact_phone: '+919876543211',
  photo_url: null,
  cached_paid_minor: 500000,
  cached_due_minor: 0,
  currency: 'INR',
  branch_name: 'Main Branch',
  branch_timezone: 'Asia/Kolkata',
};

/** Canonical 8-state response catalog matching Critical Structure Gate 11. */
export const MEMBER_ACCOUNT_OVERVIEW_MOCK_CATALOG = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: MEMBER_ACCOUNT_OVERVIEW_MESSAGES.PROFILE_LOADED,
      data: { id: FIXTURE_MEMBER_ID, memberCode: 'MEM-001' },
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: MEMBER_ACCOUNT_OVERVIEW_MESSAGES.ATTENDANCE_LOADED,
      data: [],
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      message: 'Authentication required.',
      data: null,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: 'AUTH.TOKEN.MISSING',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false as const,
      message: 'Access forbidden.',
      data: null,
      error: ERROR_CATEGORIES.FORBIDDEN,
      errorCode: 'AUTH.ROLE.FORBIDDEN',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false as const,
      message: 'Member profile linked to this account was not found.',
      data: null,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: MEMBER_ACCOUNT_OVERVIEW_ERROR_CODES.PROFILE_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      message: 'Validation failed.',
      data: null,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: 'VALIDATION.DTO.FAILED',
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false as const,
      message: 'An unexpected error occurred.',
      data: null,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false as const,
      message: 'Request timed out.',
      data: null,
      error: ERROR_CATEGORIES.TIMEOUT,
      errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
} as const;
