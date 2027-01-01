// RESPONSIBILITY: Complete 8-state mock scenario catalog for finance-payroll-management tests (Rules 109, 118).
// FLOW: Unit/contract specs -> deterministic offline fixtures (zero production imports, zero E2E/Selenium).

import { HttpStatus } from '@nestjs/common';

import {
  PayrollPaymentMode,
  PayrollStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/payroll.entity';

import type {
  PayrollsListData,
  PayrollWire,
  RawPayrollRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-types/admin-finance-payroll-management.types';

export const FIXTURE_GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const FIXTURE_BRANCH_ID = '11111111-1111-4111-8111-111111111111';
export const FIXTURE_STAFF_ID = '22222222-2222-4222-8222-222222222221';
export const FIXTURE_PAYROLL_ID = '77777777-7777-4777-8777-777777777771';
export const FIXTURE_ADMIN_USER_ID = '99999999-9999-4999-8999-999999999999';
export const FIXTURE_IDEMPOTENCY_KEY = '123e4567-e89b-42d3-a456-426614174000';

export const MOCK_RAW_PAYROLL_ROW: RawPayrollRow = {
  id: FIXTURE_PAYROLL_ID,
  staff_id: FIXTURE_STAFF_ID,
  branch_id: FIXTURE_BRANCH_ID,
  period_month: '2026-12',
  total_minor: 5000000,
  paid_minor: 3000000,
  pending_minor: 2000000,
  currency: 'INR',
  status: PayrollStatus.PARTIAL,
  paid_at: '2026-12-10T10:00:00.000Z',
  payment_mode: PayrollPaymentMode.BANK_TRANSFER,
  notes: 'First installment disbursed',
  reference_code: 'PR-2026-12-001',
  staff_name: 'Rahul Sharma',
  staff_role: 'MANAGER',
};

export const MOCK_PAYROLL_WIRE: PayrollWire = {
  id: FIXTURE_PAYROLL_ID,
  staffId: FIXTURE_STAFF_ID,
  branchId: FIXTURE_BRANCH_ID,
  month: '2026-12',
  amount: 5000000,
  totalMinor: 5000000,
  paidAmount: 3000000,
  paidMinor: 3000000,
  pendingAmount: 2000000,
  pendingMinor: 2000000,
  currency: 'INR',
  status: PayrollStatus.PARTIAL,
  paidAt: '2026-12-10T10:00:00.000Z',
  paymentMode: PayrollPaymentMode.BANK_TRANSFER,
  notes: 'First installment disbursed',
  referenceCode: 'PR-2026-12-001',
  staff: { name: 'Rahul Sharma', role: 'MANAGER' },
};

export const PAYROLL_MOCK_SCENARIOS = {
  ACTIVE: { statusCode: HttpStatus.OK, success: true, data: { payrolls: [MOCK_PAYROLL_WIRE], total: 1 } satisfies PayrollsListData },
  EMPTY: { statusCode: HttpStatus.OK, success: true, data: { payrolls: [], total: 0 } satisfies PayrollsListData },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, data: null, errorCode: 'PAYROLL.AUTH.UNAUTHENTICATED' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, data: null, errorCode: 'COMMON.AUTH.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, data: null, errorCode: 'PAYROLL.RECORD.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, data: null, errorCode: 'PAYROLL.AMOUNT.INVALID' },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, data: null, errorCode: 'PAYROLL.QUERY.FAILED' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, data: null, errorCode: 'COMMON.TIMEOUT.REQUEST' },
} as const;
