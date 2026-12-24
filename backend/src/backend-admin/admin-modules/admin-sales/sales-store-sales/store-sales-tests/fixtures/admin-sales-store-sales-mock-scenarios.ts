// RESPONSIBILITY: 8-state deterministic mock scenario catalog for sales-store-sales (Rule 113).
// FLOW: Unit tests & offline harness -> zero external DB/network deps.

import { HttpStatus } from '@nestjs/common';

import {
  SALES_STORE_ERROR_CODES,
  SALES_STORE_MESSAGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-constants/admin-sales-store-sales.constants';

export const SALES_STORE_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: SALES_STORE_MESSAGES.ORDERS_OK,
    data: {
      orders: [
        {
          id: '94000000-0000-4000-8000-000000000001',
          orderNumber: 'ORD-1001',
          total: 249900,
          totalMinor: '249900',
          currencyCode: 'INR',
          method: 'UNSPECIFIED',
          methodAvailable: false,
          status: 'PAID',
          branchId: '11111111-1111-4111-8111-111111111111',
          createdAt: '2026-12-10T10:30:00.000Z',
          items: [
            { id: '95000000-0000-4000-8000-000000000001', qty: 1, price: 249900, priceMinor: '249900', lineTotalMinor: '249900', product: { name: 'Whey Protein 1kg' } },
          ],
        },
      ],
      total: 1,
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: SALES_STORE_MESSAGES.ORDERS_OK,
    data: { orders: [], total: 0, meta: { page: 1, limit: 10, total: 0, totalPages: 0 } },
  },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, errorCode: SALES_STORE_ERROR_CODES.UNAUTHENTICATED, message: SALES_STORE_MESSAGES.ERR_UNAUTHENTICATED },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, errorCode: 'AUTH.FORBIDDEN', message: 'Forbidden' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, errorCode: SALES_STORE_ERROR_CODES.BRANCH_NOT_FOUND, message: SALES_STORE_MESSAGES.ERR_BRANCH_NOT_FOUND },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, errorCode: SALES_STORE_ERROR_CODES.INVALID_RANGE, message: SALES_STORE_MESSAGES.ERR_INVALID_RANGE },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, errorCode: SALES_STORE_ERROR_CODES.QUERY_FAILED, message: SALES_STORE_MESSAGES.ERR_QUERY_FAILED },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, errorCode: SALES_STORE_ERROR_CODES.QUERY_FAILED, message: SALES_STORE_MESSAGES.ERR_QUERY_FAILED },
} as const;
