// RESPONSIBILITY: 8-state deterministic mock scenario catalog for hr-performance-analytics (Rule 113).
// FLOW: Unit tests & offline harness -> zero external DB/network deps.

import { HttpStatus } from '@nestjs/common';

import {
  HR_PERF_ERROR_CODES,
  HR_PERF_MESSAGES,
} from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-constants/admin-hr-performance-analytics.constants';

export const HR_PERFORMANCE_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: HR_PERF_MESSAGES.LIST_OK,
    data: [
      {
        id: '44444444-4444-4444-8444-444444444441',
        name: 'Coach Arjun',
        role: 'TRAINER',
        branchName: 'Downtown Main',
        sessionsTaken: 12,
        ptAssignmentsCount: 3,
        membersAdded: 0,
        membersAddedAvailable: false,
        attendanceLogsCount: 20,
        attendancePct: 95,
        rating: 0,
        ratingAvailable: false,
        status: 'EXCELLENT',
      },
    ],
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: HR_PERF_MESSAGES.LIST_OK,
    data: [],
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    errorCode: HR_PERF_ERROR_CODES.UNAUTHENTICATED,
    message: HR_PERF_MESSAGES.ERR_UNAUTHENTICATED,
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
    errorCode: HR_PERF_ERROR_CODES.BRANCH_NOT_FOUND,
    message: HR_PERF_MESSAGES.ERR_BRANCH_NOT_FOUND,
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    errorCode: 'VALIDATION.ERROR',
    message: 'Validation failed',
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    errorCode: HR_PERF_ERROR_CODES.QUERY_FAILED,
    message: HR_PERF_MESSAGES.ERR_QUERY_FAILED,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    errorCode: HR_PERF_ERROR_CODES.QUERY_FAILED,
    message: HR_PERF_MESSAGES.ERR_QUERY_FAILED,
  },
} as const;
