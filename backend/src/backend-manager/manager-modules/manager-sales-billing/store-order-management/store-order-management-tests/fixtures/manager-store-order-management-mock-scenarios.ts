// RESPONSIBILITY: 8-state canonical mock scenario catalog for store-order-management tests (Rule 112, Gate 9).
// FLOW: Unit tests & standalone harness -> STORE_ORDER_MOCK_SCENARIOS (never imported by production runtime).

import { HttpStatus } from '@nestjs/common';

import { STORE_ORDER_ERROR_CODES } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-constants/manager-store-order-management.constants';
import {
  StoreOrderReturnStatus,
  StoreOrderStatus,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-repositories/store-order.entity';

import type { StoreOrderWire } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-types/manager-store-order-management.types';

export type StoreOrderMockScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

const SAMPLE_ORDER: StoreOrderWire = {
  id: '11111111-1111-4111-8111-111111111111',
  orderNumber: 'ORD-202612-0001',
  total: 450000,
  currency: 'INR',
  method: 'UPI',
  status: StoreOrderStatus.PAID,
  returnStatus: StoreOrderReturnStatus.NONE,
  createdAt: '2026-12-01T10:00:00.000Z',
  gstAmount: 0,
  items: [
    {
      id: '22222222-2222-4222-8222-222222222222',
      qty: 1,
      price: 450000,
      product: { name: 'Whey Protein (2kg)', unit: 'Tub' },
    },
  ],
};

/** 8-state mock response envelope catalog matching ApiResponse<T>. */
export const STORE_ORDER_MOCK_SCENARIOS: Record<
  StoreOrderMockScenarioKey,
  {
    statusCode: HttpStatus;
    success: boolean;
    errorCode?: string;
    data: { orders: StoreOrderWire[]; total: number } | null;
  }
> = {
  ACTIVE: { statusCode: HttpStatus.OK, success: true, data: { orders: [SAMPLE_ORDER], total: 1 } },
  EMPTY: { statusCode: HttpStatus.OK, success: true, data: { orders: [], total: 0 } },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    errorCode: STORE_ORDER_ERROR_CODES.UNAUTHENTICATED,
    data: null,
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    success: false,
    errorCode: 'AUTH.ROLE.FORBIDDEN',
    data: null,
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    success: false,
    errorCode: STORE_ORDER_ERROR_CODES.NOT_FOUND,
    data: null,
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    errorCode: STORE_ORDER_ERROR_CODES.INVALID_ID,
    data: null,
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    errorCode: STORE_ORDER_ERROR_CODES.QUERY_FAILED,
    data: null,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    errorCode: 'SYSTEM.REQUEST.TIMEOUT',
    data: null,
  },
};
