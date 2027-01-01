// RESPONSIBILITY: 8-state deterministic mock scenario catalog for profile-overview (Rule 113).
// FLOW: Unit tests & offline harness -> zero external DB/network deps.

import { HttpStatus } from '@nestjs/common';

import {
  ADMIN_PROFILE_ERROR_CODES,
  ADMIN_PROFILE_MESSAGES,
} from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-constants/admin-profile-overview.constants';

export const PROFILE_OVERVIEW_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: ADMIN_PROFILE_MESSAGES.FETCH_OK,
    data: {
      id: '99999999-9999-4999-8999-999999999991',
      name: 'Aarav Mehta',
      email: 'aarav@gym.local',
      phone: '+91 9876543210',
      role: 'ADMIN',
      branchName: 'Downtown Main',
      joinedAt: '2026-01-10T06:00:00.000Z',
      avatarInitial: 'A',
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: ADMIN_PROFILE_MESSAGES.PASSWORD_UPDATED_OK,
    data: null,
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    errorCode: ADMIN_PROFILE_ERROR_CODES.UNAUTHENTICATED,
    message: ADMIN_PROFILE_MESSAGES.ERR_UNAUTHENTICATED,
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    success: false,
    errorCode: 'AUTH.FORBIDDEN',
    message: 'Forbidden',
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    success: false,
    errorCode: ADMIN_PROFILE_ERROR_CODES.NOT_FOUND,
    message: ADMIN_PROFILE_MESSAGES.ERR_NOT_FOUND,
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    errorCode: ADMIN_PROFILE_ERROR_CODES.INVALID_PHONE,
    message: ADMIN_PROFILE_MESSAGES.ERR_INVALID_PHONE,
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    errorCode: ADMIN_PROFILE_ERROR_CODES.OPERATION_FAILED,
    message: ADMIN_PROFILE_MESSAGES.ERR_OPERATION_FAILED,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    errorCode: ADMIN_PROFILE_ERROR_CODES.OPERATION_FAILED,
    message: ADMIN_PROFILE_MESSAGES.ERR_OPERATION_FAILED,
  },
} as const;
