// RESPONSIBILITY: 8-state deterministic mock scenario catalog for sales-memberships (Rule 113).
// FLOW: Unit tests & offline harness -> zero external DB/network deps.

import { HttpStatus } from '@nestjs/common';

import {
  SALES_MEMBERSHIPS_ERROR_CODES,
  SALES_MEMBERSHIPS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-constants/admin-sales-memberships.constants';

export const SALES_MEMBERSHIPS_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: SALES_MEMBERSHIPS_MESSAGES.LIST_OK,
    data: {
      members: [
        {
          id: '92000000-0000-4000-8000-000000000001',
          memberId: '66666666-6666-4666-8666-666666666661',
          name: 'Aarav Sharma',
          email: 'a***@example.com',
          phone: '••••••3210',
          gender: 'MALE',
          branch: 'Andheri East',
          planId: '33333333-3333-4333-8333-333333333331',
          plan: { id: '33333333-3333-4333-8333-333333333331', name: 'Annual Pro', tier: 'GOLD' },
          billingCycle: 'ANNUAL',
          currencyCode: 'INR',
          status: 'ACTIVE',
          joinDate: '2026-12-01',
          expiryDate: '2027-11-30',
          paidAmount: 120000,
          paidAmountMinor: '120000',
          pendingAmount: 0,
          pendingAmountMinor: '0',
          createdAt: '2026-12-01T10:00:00.000Z',
        },
      ],
      total: 1,
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: SALES_MEMBERSHIPS_MESSAGES.LIST_OK,
    data: { members: [], total: 0, meta: { page: 1, limit: 10, total: 0, totalPages: 0 } },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    errorCode: SALES_MEMBERSHIPS_ERROR_CODES.UNAUTHENTICATED,
    message: SALES_MEMBERSHIPS_MESSAGES.ERR_UNAUTHENTICATED,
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
    errorCode: SALES_MEMBERSHIPS_ERROR_CODES.BRANCH_NOT_FOUND,
    message: SALES_MEMBERSHIPS_MESSAGES.ERR_BRANCH_NOT_FOUND,
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    errorCode: SALES_MEMBERSHIPS_ERROR_CODES.INVALID_RANGE,
    message: SALES_MEMBERSHIPS_MESSAGES.ERR_INVALID_RANGE,
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    errorCode: SALES_MEMBERSHIPS_ERROR_CODES.QUERY_FAILED,
    message: SALES_MEMBERSHIPS_MESSAGES.ERR_QUERY_FAILED,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    errorCode: SALES_MEMBERSHIPS_ERROR_CODES.QUERY_FAILED,
    message: SALES_MEMBERSHIPS_MESSAGES.ERR_QUERY_FAILED,
  },
} as const;
