// RESPONSIBILITY: Canonical 8-state mock scenario catalog for standalone testing of finance-staff-ledger-management (Rules 0G, 113).
// FLOW: Unit tests & harness -> STAFF_LEDGER_MOCK_SCENARIOS -> deterministic BIGINT-safe envelope assertions.

import { HttpStatus } from '@nestjs/common';

import {
  STAFF_LEDGER_ERROR_CODES,
  STAFF_LEDGER_MESSAGES,
  StaffLedgerEntryType,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-constants/admin-finance-staff-ledger-management.constants';
import { LedgerEntryDirection } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-repositories/ledger-entry.entity';

import type {
  FinanceStaffLedgerSummaryWire,
  LedgerEntryWire,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-types/admin-finance-staff-ledger-management.types';

export type StaffLedgerScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

export const MOCK_LEDGER_ENTRY: LedgerEntryWire = {
  id: '98000000-0000-4000-8000-000000000001',
  staffId: '66666666-6666-4666-8666-666666666661',
  journalId: '98000000-0000-4000-8000-000000000010',
  date: '2026-12-01T10:00:00.000Z',
  type: StaffLedgerEntryType.SALARY_GENERATED,
  direction: LedgerEntryDirection.CREDIT,
  currency: 'INR',
  credit: 5000000,
  debit: 0,
  balance: 5000000,
  openingBalance: 0,
  creditMinor: '5000000',
  debitMinor: '0',
  balanceMinor: '5000000',
  openingBalanceMinor: '0',
  referenceNo: 'PAYROLL:pr1',
};

export const MOCK_LEDGER_SUMMARY: FinanceStaffLedgerSummaryWire = {
  totalSalaryThisMonth: 5000000,
  totalSalaryPaid: 3000000,
  totalSalaryDue: 2350000,
  totalAdvanceGiven: 1000000,
  pendingPaymentsCount: 2,
  totalStaff: 4,
  activeStaff: 3,
  totalPayrollThisMonth: 5000000,
  paidCount: 1,
  pendingCount: 1,
  totalSalaryThisMonthMinor: '5000000',
  totalSalaryPaidMinor: '3000000',
  totalSalaryDueMinor: '2350000',
  totalAdvanceGivenMinor: '1000000',
  currency: 'INR',
  hasMixedCurrencies: false,
  periodMonth: '2026-12',
};

export const STAFF_LEDGER_MOCK_SCENARIOS: Readonly<
  Record<StaffLedgerScenarioKey, Readonly<Record<string, unknown>>>
> = {
  ACTIVE: { success: true, message: STAFF_LEDGER_MESSAGES.LEDGER_LOADED, data: [MOCK_LEDGER_ENTRY], requestId: '99000000-0000-4000-8000-000000000001' },
  EMPTY: { success: true, message: STAFF_LEDGER_MESSAGES.LEDGER_LOADED, data: [], requestId: '99000000-0000-4000-8000-000000000002' },
  UNAUTHORIZED: { success: false, statusCode: HttpStatus.UNAUTHORIZED, errorCode: STAFF_LEDGER_ERROR_CODES.UNAUTHENTICATED, error: 'UNAUTHORIZED', message: STAFF_LEDGER_MESSAGES.ERR_UNAUTHENTICATED, data: null, requestId: '99000000-0000-4000-8000-000000000003' },
  FORBIDDEN: { success: false, statusCode: HttpStatus.FORBIDDEN, errorCode: 'AUTH.ROLE.FORBIDDEN', error: 'FORBIDDEN', message: 'Insufficient role permissions.', data: null, requestId: '99000000-0000-4000-8000-000000000004' },
  NOT_FOUND: { success: false, statusCode: HttpStatus.NOT_FOUND, errorCode: STAFF_LEDGER_ERROR_CODES.STAFF_NOT_FOUND, error: 'NOT_FOUND', message: STAFF_LEDGER_MESSAGES.ERR_STAFF_NOT_FOUND, data: null, requestId: '99000000-0000-4000-8000-000000000005' },
  VALIDATION_ERROR: { success: false, statusCode: HttpStatus.BAD_REQUEST, errorCode: STAFF_LEDGER_ERROR_CODES.INVALID_ID, error: 'VALIDATION_ERROR', message: STAFF_LEDGER_MESSAGES.ERR_INVALID_ID, data: null, validationErrors: [{ field: 'id', message: 'Invalid UUID.' }], requestId: '99000000-0000-4000-8000-000000000006' },
  SERVER_500: { success: false, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, errorCode: STAFF_LEDGER_ERROR_CODES.QUERY_FAILED, error: 'INTERNAL_SERVER_ERROR', message: STAFF_LEDGER_MESSAGES.ERR_QUERY_FAILED, data: null, requestId: '99000000-0000-4000-8000-000000000007' },
  TIMEOUT: { success: false, statusCode: HttpStatus.GATEWAY_TIMEOUT, errorCode: 'INFRA.QUERY.TIMEOUT', error: 'TIMEOUT', message: 'Request timed out while querying staff ledger.', data: null, requestId: '99000000-0000-4000-8000-000000000008' },
};
