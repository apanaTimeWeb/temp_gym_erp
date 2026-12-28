// RESPONSIBILITY: Canonical 8-state offline mock scenario catalog for earnings-overview-and-ledger (Rules 11, 109, 14-Gate #9).
// FLOW: Jest contract/unit tests & standalone harness -> canonical ApiResponse<T> envelopes (minor units).

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_EARNINGS_ERROR_CODES,
  TRAINER_EARNINGS_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-constants/trainer-earnings-overview-and-ledger.constants';

import type { TrainerEarningsDataWire } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-types/trainer-earnings-overview-and-ledger.types';

export const EARNINGS_ACTIVE_DATA: TrainerEarningsDataWire = {
  kpis: {
    totalEarnings: 4_500_000,
    currency: 'INR',
    pendingPayouts: 1_500_000,
    sessionsCompleted: 42,
    commissionRate: 0,
    taxDeduction: 0,
    bankAccount: 'On File',
  },
  pendingPayouts: [
    { id: '77777777-7777-4777-8777-777777777701', period: '2026-12', amount: 1_500_000, currency: 'INR', status: 'pending', dueDate: '2026-12-31' },
  ],
  history: [
    { id: '77777777-7777-4777-8777-777777777702', date: '2026-11-30', type: 'Commission', description: 'Payroll 2026-11', amount: 4_500_000, currency: 'INR', status: 'settled', tdsDeducted: 0, netPayout: 4_500_000, invoiceNumber: 'PAY-2026-11' },
  ],
  historyTotal: 1,
  historyPage: 1,
  historyLimit: 10,
  totalPages: 1,
};

export const EARNINGS_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: TRAINER_EARNINGS_MESSAGES.DATA_FETCHED,
    data: EARNINGS_ACTIVE_DATA,
    meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    requestId: 'req-earnings-active',
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: TRAINER_EARNINGS_MESSAGES.DATA_FETCHED,
    data: {
      kpis: { totalEarnings: 0, currency: 'INR', pendingPayouts: 0, sessionsCompleted: 0, commissionRate: 0, taxDeduction: 0 },
      pendingPayouts: [],
      history: [],
      historyTotal: 0,
      historyPage: 1,
      historyLimit: 10,
      totalPages: 0,
    },
    meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false },
    requestId: 'req-earnings-empty',
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    message: 'Authentication is required to view earnings.',
    data: null,
    error: ERROR_CATEGORIES.UNAUTHORIZED,
    errorCode: TRAINER_EARNINGS_ERROR_CODES.UNAUTHENTICATED,
    requestId: 'req-earnings-401',
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    success: false,
    message: 'Access denied.',
    data: null,
    error: ERROR_CATEGORIES.FORBIDDEN,
    errorCode: 'SYSTEM.ACCESS.FORBIDDEN',
    requestId: 'req-earnings-403',
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    success: false,
    message: 'Trainer staff profile was not found for this gym.',
    data: null,
    error: ERROR_CATEGORIES.NOT_FOUND,
    errorCode: TRAINER_EARNINGS_ERROR_CODES.STAFF_MISSING,
    requestId: 'req-earnings-404',
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    message: 'Advance amount must be a positive integer within policy limits (minor units).',
    data: null,
    error: ERROR_CATEGORIES.VALIDATION_ERROR,
    errorCode: TRAINER_EARNINGS_ERROR_CODES.INVALID_AMOUNT,
    validationErrors: [{ field: 'amount', message: 'must be 100000..5000000' }],
    requestId: 'req-earnings-400',
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    message: 'Internal server error.',
    data: null,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: 'SYSTEM.INTERNAL.ERROR',
    requestId: 'req-earnings-500',
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    message: 'Request timed out.',
    data: null,
    error: ERROR_CATEGORIES.TIMEOUT,
    errorCode: 'SYSTEM.REQUEST.TIMEOUT',
    requestId: 'req-earnings-504',
  },
} as const;
