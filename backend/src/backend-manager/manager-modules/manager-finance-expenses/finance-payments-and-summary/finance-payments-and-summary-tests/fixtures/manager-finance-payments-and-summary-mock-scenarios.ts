// RESPONSIBILITY: Canonical 8-state mock scenario catalog for finance-payments-and-summary (Gate 8).
// FLOW: Unit tests / standalone harness -> validates all 8 canonical ApiResponse states.

import { HttpStatus } from '@nestjs/common';

import type { FinancePaymentWireData } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-types/manager-finance-payments-and-summary.types';

/** Deterministic synthetic UUIDs for unit tests and read-only harness helpers. */
export const FINANCE_PAYMENTS_SEED_IDS = {
  PAYMENT_ID: '11111111-1111-4111-8111-111111112501',
  MEMBER_ID: '22222222-2222-4222-8222-222222222501',
  GYM_ID: '33333333-3333-4333-8333-333333332501',
  BRANCH_ID: '44444444-4444-4444-8444-444444442501',
  USER_ID: '55555555-5555-4555-8555-555555552501',
  SESSION_ID: '66666666-6666-4666-8666-666666662501',
  REQUEST_ID: '77777777-7777-4777-8777-777777772501',
} as const;

export const SAMPLE_FINANCE_PAYMENT: FinancePaymentWireData = {
  id: FINANCE_PAYMENTS_SEED_IDS.PAYMENT_ID,
  memberId: FINANCE_PAYMENTS_SEED_IDS.MEMBER_ID,
  amount: 300000,
  method: 'UPI',
  status: 'PAID',
  invoiceNumber: 'INV-2026-0001',
  paidAt: '2026-12-26T09:00:00.000Z',
  gstAmount: 45763,
  discountAmount: 0,
  taxableAmount: 254237,
  member: {
    name: 'Aarav Sharma',
    email: 'aarav.sharma@gym.com',
    phone: '+919876543210',
    plan: { name: 'Gold Annual' },
  },
};

/** All 8 canonical API mock states required by Freeze Gate 9. */
export const FINANCE_PAYMENTS_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: 'Payments fetched successfully.',
    data: { payments: [SAMPLE_FINANCE_PAYMENT], total: 1 },
    requestId: FINANCE_PAYMENTS_SEED_IDS.REQUEST_ID,
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: 'Payments fetched successfully.',
    data: { payments: [], total: 0 },
    requestId: FINANCE_PAYMENTS_SEED_IDS.REQUEST_ID,
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    message: 'Authentication is required.',
    error: 'UNAUTHORIZED',
    errorCode: 'FINANCE.AUTH.UNAUTHENTICATED',
    data: null,
    requestId: FINANCE_PAYMENTS_SEED_IDS.REQUEST_ID,
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    success: false,
    message: 'Manager role is required.',
    error: 'FORBIDDEN',
    errorCode: 'AUTH.ROLE.FORBIDDEN',
    data: null,
    requestId: FINANCE_PAYMENTS_SEED_IDS.REQUEST_ID,
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    success: false,
    message: 'Resource not found.',
    error: 'NOT_FOUND',
    errorCode: 'CORE.RESOURCE.NOT_FOUND',
    data: null,
    requestId: FINANCE_PAYMENTS_SEED_IDS.REQUEST_ID,
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    message: 'Provide valid startDate and endDate where startDate is not after endDate.',
    error: 'VALIDATION_ERROR',
    errorCode: 'FINANCE.SUMMARY.INVALID_DATE_RANGE',
    data: null,
    requestId: FINANCE_PAYMENTS_SEED_IDS.REQUEST_ID,
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    message: 'Unable to load finance data right now.',
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'FINANCE.QUERY.FAILED',
    data: null,
    requestId: FINANCE_PAYMENTS_SEED_IDS.REQUEST_ID,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    message: 'Request timed out while loading finance data.',
    error: 'TIMEOUT',
    errorCode: 'CORE.REQUEST.TIMEOUT',
    data: null,
    requestId: FINANCE_PAYMENTS_SEED_IDS.REQUEST_ID,
  },
} as const;
