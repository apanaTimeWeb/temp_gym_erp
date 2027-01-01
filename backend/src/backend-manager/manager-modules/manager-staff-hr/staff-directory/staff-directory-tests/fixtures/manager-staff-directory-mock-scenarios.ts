// RESPONSIBILITY: Mandatory 8-state standalone harness scenario catalog for staff-directory (Gate 8).
// FLOW: Contract specs & offline harness -> verify ApiResponse<T> parity across all 8 states.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { STAFF_DIR_ERROR_CODES } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-constants/manager-staff-directory.constants';

export const STAFF_DIR_SCENARIO_NAMES = [
  'ACTIVE',
  'EMPTY',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'VALIDATION_ERROR',
  'SERVER_500',
  'TIMEOUT',
] as const;

export type StaffDirScenarioName = (typeof STAFF_DIR_SCENARIO_NAMES)[number];

export interface StaffDirScenarioDescriptor {
  success: boolean;
  statusCode: number;
  error?: string;
  errorCode?: string;
}

export const STAFF_DIR_MOCK_SCENARIOS: Record<StaffDirScenarioName, StaffDirScenarioDescriptor> = {
  ACTIVE: { success: true, statusCode: HttpStatus.OK },
  EMPTY: { success: true, statusCode: HttpStatus.OK },
  UNAUTHORIZED: { success: false, statusCode: HttpStatus.UNAUTHORIZED, error: ERROR_CATEGORIES.UNAUTHORIZED, errorCode: STAFF_DIR_ERROR_CODES.UNAUTHENTICATED },
  FORBIDDEN: { success: false, statusCode: HttpStatus.FORBIDDEN, error: ERROR_CATEGORIES.FORBIDDEN, errorCode: 'AUTH.ACCESS.FORBIDDEN' },
  NOT_FOUND: { success: false, statusCode: HttpStatus.NOT_FOUND, error: ERROR_CATEGORIES.NOT_FOUND, errorCode: STAFF_DIR_ERROR_CODES.NOT_FOUND },
  VALIDATION_ERROR: { success: false, statusCode: HttpStatus.BAD_REQUEST, error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: STAFF_DIR_ERROR_CODES.INVALID_PHONE },
  SERVER_500: { success: false, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, errorCode: STAFF_DIR_ERROR_CODES.OPERATION_FAILED },
  TIMEOUT: { success: false, statusCode: HttpStatus.REQUEST_TIMEOUT, error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, errorCode: 'SYSTEM.REQUEST.TIMEOUT' },
};
