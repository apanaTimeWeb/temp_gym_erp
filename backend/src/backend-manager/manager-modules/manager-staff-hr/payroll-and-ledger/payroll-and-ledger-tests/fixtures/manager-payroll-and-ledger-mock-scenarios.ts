// RESPONSIBILITY: Mandatory 8-state standalone harness mock scenario catalog for payroll-and-ledger (Gate 8).
// FLOW: Contract specs & offline harness -> enumerate all canonical API envelope states.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { PAYROLL_LEDGER_ERROR_CODES } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-constants/manager-payroll-and-ledger.constants';

export const PAYROLL_LEDGER_SCENARIO_NAMES = [
  'ACTIVE',
  'EMPTY',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'VALIDATION_ERROR',
  'SERVER_500',
  'TIMEOUT',
] as const;

export type PayrollLedgerScenarioName = (typeof PAYROLL_LEDGER_SCENARIO_NAMES)[number];

export interface PayrollLedgerScenarioDescriptor {
  success: boolean;
  statusCode: number;
  error?: string;
  errorCode?: string;
}

export const PAYROLL_LEDGER_MOCK_SCENARIOS: Record<PayrollLedgerScenarioName, PayrollLedgerScenarioDescriptor> = {
  ACTIVE: { success: true, statusCode: HttpStatus.OK },
  EMPTY: { success: true, statusCode: HttpStatus.OK },
  UNAUTHORIZED: { success: false, statusCode: HttpStatus.UNAUTHORIZED, error: ERROR_CATEGORIES.UNAUTHORIZED, errorCode: PAYROLL_LEDGER_ERROR_CODES.UNAUTHENTICATED },
  FORBIDDEN: { success: false, statusCode: HttpStatus.FORBIDDEN, error: ERROR_CATEGORIES.FORBIDDEN, errorCode: 'AUTH.ACCESS.FORBIDDEN' },
  NOT_FOUND: { success: false, statusCode: HttpStatus.NOT_FOUND, error: ERROR_CATEGORIES.NOT_FOUND, errorCode: PAYROLL_LEDGER_ERROR_CODES.PAYROLL_NOT_FOUND },
  VALIDATION_ERROR: { success: false, statusCode: HttpStatus.BAD_REQUEST, error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: PAYROLL_LEDGER_ERROR_CODES.INVALID_AMOUNT },
  SERVER_500: { success: false, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, errorCode: PAYROLL_LEDGER_ERROR_CODES.OPERATION_FAILED },
  TIMEOUT: { success: false, statusCode: HttpStatus.REQUEST_TIMEOUT, error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, errorCode: 'SYSTEM.REQUEST.TIMEOUT' },
};
