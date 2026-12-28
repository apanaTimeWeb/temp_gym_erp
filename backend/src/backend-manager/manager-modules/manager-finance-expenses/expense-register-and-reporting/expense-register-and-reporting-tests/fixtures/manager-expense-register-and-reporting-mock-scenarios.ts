// RESPONSIBILITY: Canonical 8-state mock scenario catalog for expense-register-and-reporting (Gate 8).
// FLOW: Unit tests / standalone harness -> validates all 8 canonical ApiResponse states.

import { HttpStatus } from '@nestjs/common';

import type { ManagerExpenseWireData } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-types/manager-expense-register-and-reporting.types';

/** Deterministic synthetic UUIDs for unit tests and read-only harness helpers. */
export const EXPENSE_REGISTER_SEED_IDS = {
  EXPENSE_ID: '11111111-1111-4111-8111-111111112401',
  GYM_ID: '22222222-2222-4222-8222-222222222401',
  BRANCH_ID: '33333333-3333-4333-8333-333333332401',
  USER_ID: '44444444-4444-4444-8444-444444442401',
  SESSION_ID: '55555555-5555-4555-8555-555555552401',
  REQUEST_ID: '66666666-6666-4666-8666-666666662401',
  IDEMPOTENCY_KEY: '77777777-7777-4777-8777-777777772401',
} as const;

export const SAMPLE_MANAGER_EXPENSE: ManagerExpenseWireData = {
  id: EXPENSE_REGISTER_SEED_IDS.EXPENSE_ID,
  title: 'Electricity Bill - December',
  category: 'Electricity',
  amount: 300000,
  date: '2026-12-26',
  status: 'PAID',
  referenceNo: 'BILL-2026-1201',
  vendorName: 'State Electricity Board',
  paymentMode: 'NetBanking',
  approvedBy: EXPENSE_REGISTER_SEED_IDS.USER_ID,
  createdAt: '2026-12-26T08:00:00.000Z',
  isRecurring: false,
};

/** All 8 canonical API mock states required by Freeze Gate 9. */
export const EXPENSE_REGISTER_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: 'Expenses fetched successfully.',
    data: { expenses: [SAMPLE_MANAGER_EXPENSE], total: 1, page: 1, limit: 10 },
    requestId: EXPENSE_REGISTER_SEED_IDS.REQUEST_ID,
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: 'Expenses fetched successfully.',
    data: { expenses: [], total: 0, page: 1, limit: 10 },
    requestId: EXPENSE_REGISTER_SEED_IDS.REQUEST_ID,
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    message: 'Authentication is required.',
    error: 'UNAUTHORIZED',
    errorCode: 'EXPENSES.AUTH.UNAUTHENTICATED',
    data: null,
    requestId: EXPENSE_REGISTER_SEED_IDS.REQUEST_ID,
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    success: false,
    message: 'Manager role is required.',
    error: 'FORBIDDEN',
    errorCode: 'AUTH.ROLE.FORBIDDEN',
    data: null,
    requestId: EXPENSE_REGISTER_SEED_IDS.REQUEST_ID,
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    success: false,
    message: 'Expense record was not found.',
    error: 'NOT_FOUND',
    errorCode: 'EXPENSES.EXPENSE.NOT_FOUND',
    data: null,
    requestId: EXPENSE_REGISTER_SEED_IDS.REQUEST_ID,
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    message: 'Provide valid startDate and endDate where startDate is not after endDate.',
    error: 'VALIDATION_ERROR',
    errorCode: 'EXPENSES.EXPENSE.INVALID_DATE_RANGE',
    data: null,
    requestId: EXPENSE_REGISTER_SEED_IDS.REQUEST_ID,
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    message: 'Unable to load expense data right now.',
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'EXPENSES.QUERY.FAILED',
    data: null,
    requestId: EXPENSE_REGISTER_SEED_IDS.REQUEST_ID,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    message: 'Request timed out while loading expenses.',
    error: 'TIMEOUT',
    errorCode: 'CORE.REQUEST.TIMEOUT',
    data: null,
    requestId: EXPENSE_REGISTER_SEED_IDS.REQUEST_ID,
  },
} as const;
