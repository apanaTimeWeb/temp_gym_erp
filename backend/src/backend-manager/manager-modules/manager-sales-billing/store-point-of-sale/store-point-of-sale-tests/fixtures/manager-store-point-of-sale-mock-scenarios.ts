// RESPONSIBILITY: Mandatory 8-state standalone harness scenario catalog for store-point-of-sale (Gate 8).
// FLOW: Contract tests & offline harness -> verify ApiResponse<T> parity across all 8 states.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { STORE_POS_ERROR_CODES } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-constants/manager-store-point-of-sale.constants';

export const STORE_POS_SCENARIO_NAMES = [
  'ACTIVE',
  'EMPTY',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'VALIDATION_ERROR',
  'SERVER_500',
  'TIMEOUT',
] as const;

export type StorePosScenarioName = (typeof STORE_POS_SCENARIO_NAMES)[number];

export interface StorePosScenarioDescriptor {
  success: boolean;
  statusCode: number;
  error?: string;
  errorCode?: string;
}

/** Deterministic catalog verifying all 8 required standalone harness states. */
export const STORE_POS_MOCK_SCENARIOS: Record<StorePosScenarioName, StorePosScenarioDescriptor> = {
  ACTIVE: { success: true, statusCode: HttpStatus.CREATED },
  EMPTY: { success: true, statusCode: HttpStatus.OK },
  UNAUTHORIZED: {
    success: false,
    statusCode: HttpStatus.UNAUTHORIZED,
    error: ERROR_CATEGORIES.UNAUTHORIZED,
    errorCode: STORE_POS_ERROR_CODES.UNAUTHENTICATED,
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
    errorCode: STORE_POS_ERROR_CODES.PRODUCT_UNAVAILABLE,
  },
  VALIDATION_ERROR: {
    success: false,
    statusCode: HttpStatus.BAD_REQUEST,
    error: ERROR_CATEGORIES.VALIDATION_ERROR,
    errorCode: STORE_POS_ERROR_CODES.INVALID_ORDER,
  },
  SERVER_500: {
    success: false,
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: STORE_POS_ERROR_CODES.CHECKOUT_FAILED,
  },
  TIMEOUT: {
    success: false,
    statusCode: HttpStatus.REQUEST_TIMEOUT,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: 'SYSTEM.REQUEST.TIMEOUT',
  },
};
