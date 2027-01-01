// RESPONSIBILITY: Provides deterministic 8-state offline mock scenario catalog for billing-invoices-management tests (Rule 0G-D / Gate 11).
// FLOW: Unit & Contract tests -> INVOICES_MOCK_SCENARIOS -> verifies exact ApiSuccess / ApiFailure envelope shapes.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  DEFAULT_UNCONFIGURED_RECOVERY_POLICY,
  SUPERADMIN_INVOICES_ERROR_CODES,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-constants/superadmin-billing-invoices-management.constants';

import type {
  InvoiceRecoveryCenterWirePayload,
  InvoiceWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';

const SAMPLE_INVOICE: InvoiceWireItem = {
  id: '11111111-1111-4111-8111-111111111111',
  tenantId: '22222222-2222-4222-8222-222222222222',
  tenantName: 'Iron Paradise',
  amount: 499950,
  currency: 'INR',
  status: 'PAID',
  issuedAt: '2026-12-01T00:00:00.000Z',
  dueDate: '2026-12-01T00:00:00.000Z',
  paidAt: '2026-12-01T00:00:00.000Z',
  paymentMethod: 'UPI',
  invoiceType: 'ONE_TIME',
  planName: 'Pro',
};

const EMPTY_RECOVERY: InvoiceRecoveryCenterWirePayload = {
  summary: { failed: 0, inRecovery: 0, recoveredIncome: 0, unrecoveredIncome: 0, currency: 'INR' },
  recovery: [],
  reconciliation: [],
  policy: { ...DEFAULT_UNCONFIGURED_RECOVERY_POLICY },
};

/** Standard 8-state offline mock catalog matching ApiSuccess / ApiFailure envelopes strictly. */
export const INVOICES_MOCK_SCENARIOS = {
  success: {
    success: true as const,
    message: 'Invoices loaded.',
    data: [SAMPLE_INVOICE],
    requestId: '00000000-0000-4000-8000-000000000101',
  },
  empty: {
    success: true as const,
    message: 'Invoices loaded.',
    data: [] as InvoiceWireItem[],
    requestId: '00000000-0000-4000-8000-000000000102',
  },
  recoveryEmpty: {
    success: true as const,
    message: 'Recovery center loaded.',
    data: EMPTY_RECOVERY,
    requestId: '00000000-0000-4000-8000-000000000103',
  },
  validationError: {
    success: false as const,
    message: 'Validation failed.',
    data: null,
    error: ERROR_CATEGORIES.VALIDATION_ERROR,
    errorCode: SUPERADMIN_INVOICES_ERROR_CODES.AMOUNT_OUT_OF_RANGE,
    statusCode: HttpStatus.BAD_REQUEST,
    requestId: '00000000-0000-4000-8000-000000000104',
    validationErrors: [{ field: 'amount', message: 'Payment amount must be positive.' }],
  },
  unauthorized: {
    success: false as const,
    message: 'Authentication required.',
    data: null,
    error: ERROR_CATEGORIES.UNAUTHORIZED,
    errorCode: SUPERADMIN_INVOICES_ERROR_CODES.UNAUTHENTICATED,
    statusCode: HttpStatus.UNAUTHORIZED,
    requestId: '00000000-0000-4000-8000-000000000105',
  },
  forbidden: {
    success: false as const,
    message: 'Forbidden resource.',
    data: null,
    error: ERROR_CATEGORIES.FORBIDDEN,
    errorCode: 'AUTH.ROLE.FORBIDDEN',
    statusCode: HttpStatus.FORBIDDEN,
    requestId: '00000000-0000-4000-8000-000000000106',
  },
  notFound: {
    success: false as const,
    message: 'Invoice PDF is not available yet.',
    data: null,
    error: ERROR_CATEGORIES.NOT_FOUND,
    errorCode: SUPERADMIN_INVOICES_ERROR_CODES.PDF_NOT_AVAILABLE,
    statusCode: HttpStatus.NOT_FOUND,
    requestId: '00000000-0000-4000-8000-000000000107',
  },
  serverError: {
    success: false as const,
    message: 'Internal server error.',
    data: null,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR',
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    requestId: '00000000-0000-4000-8000-000000000108',
  },
} as const;
