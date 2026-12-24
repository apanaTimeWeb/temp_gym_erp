// RESPONSIBILITY: 8-state deterministic mock scenario catalog for sales-membership-report (Rule 113).
// FLOW: Unit tests & offline harness -> zero external DB/network deps.

import { HttpStatus } from '@nestjs/common';

import {
  SALES_MEM_REPORT_ERROR_CODES,
  SALES_MEM_REPORT_MESSAGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-constants/admin-sales-membership-report.constants';

export const SALES_MEM_REPORT_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: SALES_MEM_REPORT_MESSAGES.REPORT_OK,
    data: {
      report: [
        {
          id: 1,
          planId: '33333333-3333-4333-8333-333333333331',
          name: 'Gold Annual',
          plan: 'Gold Annual',
          currencyCode: 'INR',
          totalMembers: 12,
          activeMembers: 10,
          revenue: 420000,
          revenueMinor: '420000',
          receivable: 500000,
          receivableMinor: '500000',
          received: 420000,
          receivedMinor: '420000',
          remaining: 80000,
          remainingMinor: '80000',
          refund: 0,
          refundMinor: '0',
          refundAttributed: false,
          renewalCount: 3,
          referralSource: 'INSTAGRAM',
          couponCode: 'GOLD10',
        },
      ],
      totals: {
        currencyCode: 'INR',
        activeCount: 10,
        revenue: 400000,
        revenueMinor: '400000',
        totalReceivable: 500000,
        totalReceivableMinor: '500000',
        totalReceived: 420000,
        totalReceivedMinor: '420000',
        remaining: 80000,
        remainingMinor: '80000',
        refunds: 20000,
        refundsMinor: '20000',
        refundAttributedByPlan: false,
      },
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: SALES_MEM_REPORT_MESSAGES.REPORT_OK,
    data: {
      report: [],
      totals: {
        currencyCode: 'INR',
        activeCount: 0,
        revenue: 0,
        revenueMinor: '0',
        totalReceivable: 0,
        totalReceivableMinor: '0',
        totalReceived: 0,
        totalReceivedMinor: '0',
        remaining: 0,
        remainingMinor: '0',
        refunds: 0,
        refundsMinor: '0',
        refundAttributedByPlan: false,
      },
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    errorCode: SALES_MEM_REPORT_ERROR_CODES.UNAUTHENTICATED,
    message: SALES_MEM_REPORT_MESSAGES.ERR_UNAUTHENTICATED,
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
    errorCode: SALES_MEM_REPORT_ERROR_CODES.BRANCH_NOT_FOUND,
    message: SALES_MEM_REPORT_MESSAGES.ERR_BRANCH_NOT_FOUND,
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    errorCode: SALES_MEM_REPORT_ERROR_CODES.INVALID_RANGE,
    message: SALES_MEM_REPORT_MESSAGES.ERR_INVALID_RANGE,
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    errorCode: SALES_MEM_REPORT_ERROR_CODES.QUERY_FAILED,
    message: SALES_MEM_REPORT_MESSAGES.ERR_QUERY_FAILED,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    errorCode: SALES_MEM_REPORT_ERROR_CODES.QUERY_FAILED,
    message: SALES_MEM_REPORT_MESSAGES.ERR_QUERY_FAILED,
  },
} as const;
