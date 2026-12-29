// RESPONSIBILITY: Canonical 8-state mock scenario catalog for standalone testing of billing-subscription-payment-methods (Rules 0G, 113).
// FLOW: Unit tests & harness -> PAYMENT_METHODS_MOCK_SCENARIOS -> deterministic PCI-safe envelope assertions.

import { HttpStatus } from '@nestjs/common';

import {
  PAYMENT_METHODS_ERROR_CODES,
  PAYMENT_METHODS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-constants/admin-billing-subscription-payment-methods.constants';
import { TenantPaymentMethodType } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-repositories/tenant-payment-method.entity';

import type { PaymentMethodWire } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-types/admin-billing-subscription-payment-methods.types';

export type PaymentMethodsScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

/** PCI-safe synthetic payment method fixtures (zero raw PAN/CVV/gateway tokens). */
export const MOCK_PAYMENT_METHOD_CARD: PaymentMethodWire = {
  id: '94000000-0000-4000-8000-000000000001',
  type: TenantPaymentMethodType.CARD,
  brand: 'Visa',
  last4: '4242',
  expiryMonth: 12,
  expiryYear: 2028,
  isDefault: true,
};

export const MOCK_PAYMENT_METHOD_UPI: PaymentMethodWire = {
  id: '94000000-0000-4000-8000-000000000002',
  type: TenantPaymentMethodType.UPI,
  upiId: 'gy••••••@okaxis',
  isDefault: false,
};

/** All 8 mandatory standalone scenarios matching canonical ApiResponse<T> envelopes. */
export const PAYMENT_METHODS_MOCK_SCENARIOS: Readonly<
  Record<PaymentMethodsScenarioKey, Readonly<Record<string, unknown>>>
> = {
  ACTIVE: {
    success: true,
    message: PAYMENT_METHODS_MESSAGES.LIST_LOADED,
    data: [MOCK_PAYMENT_METHOD_CARD, MOCK_PAYMENT_METHOD_UPI],
    requestId: '95000000-0000-4000-8000-000000000001',
  },
  EMPTY: {
    success: true,
    message: PAYMENT_METHODS_MESSAGES.LIST_LOADED,
    data: [],
    requestId: '95000000-0000-4000-8000-000000000002',
  },
  UNAUTHORIZED: {
    success: false,
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: PAYMENT_METHODS_ERROR_CODES.UNAUTHENTICATED,
    error: 'UNAUTHORIZED',
    message: PAYMENT_METHODS_MESSAGES.ERR_UNAUTHENTICATED,
    data: null,
    requestId: '95000000-0000-4000-8000-000000000003',
  },
  FORBIDDEN: {
    success: false,
    statusCode: HttpStatus.FORBIDDEN,
    errorCode: 'AUTH.ROLE.FORBIDDEN',
    error: 'FORBIDDEN',
    message: 'Insufficient role permissions.',
    data: null,
    requestId: '95000000-0000-4000-8000-000000000004',
  },
  NOT_FOUND: {
    success: false,
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: PAYMENT_METHODS_ERROR_CODES.NOT_FOUND,
    error: 'NOT_FOUND',
    message: PAYMENT_METHODS_MESSAGES.ERR_NOT_FOUND,
    data: null,
    requestId: '95000000-0000-4000-8000-000000000005',
  },
  VALIDATION_ERROR: {
    success: false,
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: PAYMENT_METHODS_ERROR_CODES.INVALID_ID,
    error: 'VALIDATION_ERROR',
    message: PAYMENT_METHODS_MESSAGES.ERR_INVALID_ID,
    data: null,
    validationErrors: [{ field: 'id', message: 'id must be a valid UUID.' }],
    requestId: '95000000-0000-4000-8000-000000000006',
  },
  SERVER_500: {
    success: false,
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: PAYMENT_METHODS_ERROR_CODES.QUERY_FAILED,
    error: 'INTERNAL_SERVER_ERROR',
    message: PAYMENT_METHODS_MESSAGES.ERR_QUERY_FAILED,
    data: null,
    requestId: '95000000-0000-4000-8000-000000000007',
  },
  TIMEOUT: {
    success: false,
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    errorCode: 'INFRA.QUERY.TIMEOUT',
    error: 'TIMEOUT',
    message: 'Request timed out while loading payment methods.',
    data: null,
    requestId: '95000000-0000-4000-8000-000000000008',
  },
};
