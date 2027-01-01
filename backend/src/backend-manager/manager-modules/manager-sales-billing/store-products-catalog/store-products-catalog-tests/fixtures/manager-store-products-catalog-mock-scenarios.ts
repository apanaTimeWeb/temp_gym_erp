// RESPONSIBILITY: 8-state canonical mock scenario catalog for store-products-catalog tests (Rule 112, Gate 9).
// FLOW: Unit tests & standalone harness -> STORE_PRODUCT_MOCK_SCENARIOS (never imported by production runtime).

import { HttpStatus } from '@nestjs/common';

import { STORE_PRODUCT_ERROR_CODES } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-constants/manager-store-products-catalog.constants';

import type { StoreProductWire } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-types/manager-store-products-catalog.types';

export type StoreProductMockScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

const SAMPLE_PRODUCT: StoreProductWire = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Whey Protein (2kg)',
  category: 'Supplements',
  price: 450000,
  stock: 25,
  isActive: true,
  currency: 'INR',
  sku: 'SUP-WHEY-001',
  reorderThreshold: 10,
  unit: 'Tub',
  costPrice: 380000,
};

/** 8-state mock response envelope catalog matching ApiResponse<T>. */
export const STORE_PRODUCT_MOCK_SCENARIOS: Record<
  StoreProductMockScenarioKey,
  {
    statusCode: HttpStatus;
    success: boolean;
    errorCode?: string;
    data: { products: StoreProductWire[]; total: number } | null;
  }
> = {
  ACTIVE: { statusCode: HttpStatus.OK, success: true, data: { products: [SAMPLE_PRODUCT], total: 1 } },
  EMPTY: { statusCode: HttpStatus.OK, success: true, data: { products: [], total: 0 } },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    errorCode: STORE_PRODUCT_ERROR_CODES.UNAUTHENTICATED,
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
    errorCode: STORE_PRODUCT_ERROR_CODES.NOT_FOUND,
    data: null,
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    errorCode: STORE_PRODUCT_ERROR_CODES.INVALID_ID,
    data: null,
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    errorCode: STORE_PRODUCT_ERROR_CODES.QUERY_FAILED,
    data: null,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    errorCode: 'SYSTEM.REQUEST.TIMEOUT',
    data: null,
  },
};
