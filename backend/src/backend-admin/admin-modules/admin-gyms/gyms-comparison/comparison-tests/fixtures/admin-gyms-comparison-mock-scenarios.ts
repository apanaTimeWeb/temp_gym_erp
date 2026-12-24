// RESPONSIBILITY: 8-state deterministic mock scenario catalog for gyms-comparison (Rule 113).
// FLOW: Unit tests & offline harness -> zero external DB/network deps.

import { HttpStatus } from '@nestjs/common';

import {
  GYMS_COMPARISON_ERROR_CODES,
  GYMS_COMPARISON_MESSAGES,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-constants/admin-gyms-comparison.constants';

export const GYMS_COMPARISON_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: GYMS_COMPARISON_MESSAGES.LIST_OK,
    data: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Downtown Main',
        branchCode: 'BR-01',
        location: 'MG Road, Mumbai, MH',
        status: 'ACTIVE',
        revenue: 150000,
        revenueMinor: '150000',
        expenses: 60000,
        expensesMinor: '60000',
        approvedExpensesMinor: '40000',
        paidPayrollMinor: '20000',
        netProfit: 90000,
        netProfitMinor: '90000',
        studentsCount: 120,
        staffCount: 8,
        equipmentCount: 0,
        equipmentCountAvailable: false,
        currentOccupancy: 14,
        maxCapacity: 150,
        openingTime: '06:00',
        closingTime: '22:00',
        currencyCode: 'INR',
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        name: 'Westside Studio',
        branchCode: 'BR-02',
        location: 'Andheri, Mumbai, MH',
        status: 'ACTIVE',
        revenue: 100000,
        revenueMinor: '100000',
        expenses: 50000,
        expensesMinor: '50000',
        approvedExpensesMinor: '30000',
        paidPayrollMinor: '20000',
        netProfit: 50000,
        netProfitMinor: '50000',
        studentsCount: 80,
        staffCount: 5,
        equipmentCount: 0,
        equipmentCountAvailable: false,
        currentOccupancy: 9,
        maxCapacity: 100,
        openingTime: '06:30',
        closingTime: '21:30',
        currencyCode: 'INR',
      },
    ],
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: GYMS_COMPARISON_MESSAGES.LIST_OK,
    data: [],
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    errorCode: GYMS_COMPARISON_ERROR_CODES.UNAUTHENTICATED,
    message: GYMS_COMPARISON_MESSAGES.ERR_UNAUTHENTICATED,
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
    errorCode: 'RESOURCE.NOT_FOUND',
    message: 'Not found',
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    errorCode: GYMS_COMPARISON_ERROR_CODES.INVALID_RANGE,
    message: GYMS_COMPARISON_MESSAGES.ERR_INVALID_RANGE,
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    errorCode: GYMS_COMPARISON_ERROR_CODES.QUERY_FAILED,
    message: GYMS_COMPARISON_MESSAGES.ERR_QUERY_FAILED,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    errorCode: GYMS_COMPARISON_ERROR_CODES.QUERY_FAILED,
    message: GYMS_COMPARISON_MESSAGES.ERR_QUERY_FAILED,
  },
} as const;
