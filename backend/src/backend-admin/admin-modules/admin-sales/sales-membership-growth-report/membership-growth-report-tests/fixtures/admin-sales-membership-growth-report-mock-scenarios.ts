// RESPONSIBILITY: 8-state deterministic mock scenario catalog for sales-membership-growth-report (Rule 113).
// FLOW: Unit tests & offline harness -> zero external DB/network deps.

import { HttpStatus } from '@nestjs/common';

import {
  MEM_GROWTH_ERROR_CODES,
  MEM_GROWTH_MESSAGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-constants/admin-sales-membership-growth-report.constants';

export const MEM_GROWTH_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: MEM_GROWTH_MESSAGES.REPORT_OK,
    data: {
      membershipGrowth: [
        {
          gymId: '11111111-1111-4111-8111-111111111111',
          gymName: 'Downtown Main',
          newMembers: 12,
          renewals: 8,
          exits: 3,
          netGrowth: 9,
          activeMembers: 140,
        },
        {
          gymId: '22222222-2222-4222-8222-222222222222',
          gymName: 'Westside Hub',
          newMembers: 5,
          renewals: 2,
          exits: 1,
          netGrowth: 4,
          activeMembers: 60,
        },
      ],
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: MEM_GROWTH_MESSAGES.REPORT_OK,
    data: { membershipGrowth: [] },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    errorCode: MEM_GROWTH_ERROR_CODES.UNAUTHENTICATED,
    message: MEM_GROWTH_MESSAGES.ERR_UNAUTHENTICATED,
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
    errorCode: MEM_GROWTH_ERROR_CODES.BRANCH_NOT_FOUND,
    message: MEM_GROWTH_MESSAGES.ERR_BRANCH_NOT_FOUND,
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    errorCode: MEM_GROWTH_ERROR_CODES.INVALID_RANGE,
    message: MEM_GROWTH_MESSAGES.ERR_INVALID_RANGE,
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    errorCode: MEM_GROWTH_ERROR_CODES.QUERY_FAILED,
    message: MEM_GROWTH_MESSAGES.ERR_QUERY_FAILED,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    errorCode: MEM_GROWTH_ERROR_CODES.QUERY_FAILED,
    message: MEM_GROWTH_MESSAGES.ERR_QUERY_FAILED,
  },
} as const;
