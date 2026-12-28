// RESPONSIBILITY: Mandatory 8-state standalone harness mock scenarios for sales-overview (Gate 8).
// FLOW: Contract tests & offline harness -> enumerate all canonical API envelope states.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { MANAGER_SALES_OVERVIEW_ERROR_CODES } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-constants/manager-sales-overview.constants';

export const SALES_OVERVIEW_SCENARIO_NAMES = [
  'ACTIVE',
  'EMPTY',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'VALIDATION_ERROR',
  'SERVER_500',
  'TIMEOUT',
] as const;

export type SalesOverviewScenarioName = (typeof SALES_OVERVIEW_SCENARIO_NAMES)[number];

export interface SalesOverviewScenarioDescriptor {
  success: boolean;
  statusCode: number;
  error?: string;
  errorCode?: string;
}

/** Deterministic catalog verifying ApiResponse<T> parity across all 8 harness states. */
export const SALES_OVERVIEW_MOCK_SCENARIOS: Record<SalesOverviewScenarioName, SalesOverviewScenarioDescriptor> = {
  ACTIVE: { success: true, statusCode: HttpStatus.OK },
  EMPTY: { success: true, statusCode: HttpStatus.OK },
  UNAUTHORIZED: {
    success: false,
    statusCode: HttpStatus.UNAUTHORIZED,
    error: ERROR_CATEGORIES.UNAUTHORIZED,
    errorCode: MANAGER_SALES_OVERVIEW_ERROR_CODES.UNAUTHENTICATED,
  },
  FORBIDDEN: {
    success: false,
    statusCode: HttpStatus.FORBIDDEN,
    error: ERROR_CATEGORIES.FORBIDDEN,
    errorCode: 'AUTH.ACCESS.FORBIDDEN',
  },
  NOT_FOUND: {
    success: false,
    statusCode: HttpStatus.NOT_FOUND,
    error: ERROR_CATEGORIES.NOT_FOUND,
    errorCode: 'SALES.OVERVIEW.NOT_FOUND',
  },
  VALIDATION_ERROR: {
    success: false,
    statusCode: HttpStatus.BAD_REQUEST,
    error: ERROR_CATEGORIES.VALIDATION_ERROR,
    errorCode: MANAGER_SALES_OVERVIEW_ERROR_CODES.INVALID_DATE_RANGE,
  },
  SERVER_500: {
    success: false,
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: MANAGER_SALES_OVERVIEW_ERROR_CODES.QUERY_FAILED,
  },
  TIMEOUT: {
    success: false,
    statusCode: HttpStatus.REQUEST_TIMEOUT,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: 'SYSTEM.REQUEST.TIMEOUT',
  },
};
