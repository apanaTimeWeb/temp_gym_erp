// RESPONSIBILITY: Canonical 8-state mock scenario catalog for standalone testing of billing-coupons-management (Rules 0G, 113).
// FLOW: Unit tests & harness -> COUPONS_MOCK_SCENARIOS -> deterministic envelope assertions.

import { HttpStatus } from '@nestjs/common';

import {
  COUPONS_ERROR_CODES,
  COUPONS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-constants/admin-billing-coupons-management.constants';
import {
  CouponDiscountType,
  CouponStatus,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/coupon.entity';

import type {
  CouponsKpiWire,
  CouponWire,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-types/admin-billing-coupons-management.types';

export type CouponsScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

/** Synthetic coupon fixture matching Rule 109 minor units + ISO-4217 currency. */
export const MOCK_COUPON_ITEM: CouponWire = {
  id: '92000000-0000-4000-8000-000000000001',
  code: 'WELCOME20',
  description: '20% off for new gym members',
  type: CouponDiscountType.PERCENT,
  value: 20,
  discountValueMinor: 0,
  discountPercent: 20,
  minOrderAmountMinor: 100000,
  minOrderAmount: 100000,
  maxDiscountMinor: 50000,
  maxDiscount: 50000,
  currency: 'INR',
  usageLimit: 200,
  usedCount: 15,
  assignedGyms: ['all'],
  assignedGymNames: ['All Gyms'],
  validFrom: '2026-01-01',
  validUntil: '2027-12-31',
  status: CouponStatus.ACTIVE,
  createdAt: '2026-01-01T00:00:00.000Z',
};

/** Synthetic real-redemption KPI fixture (Rule 118). */
export const MOCK_COUPONS_KPI_FIXTURE: CouponsKpiWire = {
  totalCoupons: 2,
  activeCoupons: 1,
  totalRedeemed: 15,
  revenueLostMinor: 75000,
  revenueLost: 75000,
  currency: 'INR',
  hasMixedCurrencies: false,
};

/** All 8 mandatory standalone scenarios matching canonical ApiResponse<T> envelopes. */
export const COUPONS_MOCK_SCENARIOS: Readonly<
  Record<CouponsScenarioKey, Readonly<Record<string, unknown>>>
> = {
  ACTIVE: {
    success: true,
    message: COUPONS_MESSAGES.LIST_LOADED,
    data: [MOCK_COUPON_ITEM],
    meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    requestId: '93000000-0000-4000-8000-000000000001',
  },
  EMPTY: {
    success: true,
    message: COUPONS_MESSAGES.LIST_LOADED,
    data: [],
    meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false },
    requestId: '93000000-0000-4000-8000-000000000002',
  },
  UNAUTHORIZED: {
    success: false,
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: COUPONS_ERROR_CODES.UNAUTHENTICATED,
    error: 'UNAUTHORIZED',
    message: COUPONS_MESSAGES.ERR_UNAUTHENTICATED,
    data: null,
    requestId: '93000000-0000-4000-8000-000000000003',
  },
  FORBIDDEN: {
    success: false,
    statusCode: HttpStatus.FORBIDDEN,
    errorCode: 'AUTH.ROLE.FORBIDDEN',
    error: 'FORBIDDEN',
    message: 'Insufficient role permissions.',
    data: null,
    requestId: '93000000-0000-4000-8000-000000000004',
  },
  NOT_FOUND: {
    success: false,
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: COUPONS_ERROR_CODES.NOT_FOUND,
    error: 'NOT_FOUND',
    message: COUPONS_MESSAGES.ERR_NOT_FOUND,
    data: null,
    requestId: '93000000-0000-4000-8000-000000000005',
  },
  VALIDATION_ERROR: {
    success: false,
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: COUPONS_ERROR_CODES.INVALID_DATE_RANGE,
    error: 'VALIDATION_ERROR',
    message: COUPONS_MESSAGES.ERR_INVALID_DATE_RANGE,
    data: null,
    validationErrors: [{ field: 'validUntil', message: 'Invalid calendar date range.' }],
    requestId: '93000000-0000-4000-8000-000000000006',
  },
  SERVER_500: {
    success: false,
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: COUPONS_ERROR_CODES.QUERY_FAILED,
    error: 'INTERNAL_SERVER_ERROR',
    message: COUPONS_MESSAGES.ERR_QUERY_FAILED,
    data: null,
    requestId: '93000000-0000-4000-8000-000000000007',
  },
  TIMEOUT: {
    success: false,
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    errorCode: 'INFRA.QUERY.TIMEOUT',
    error: 'TIMEOUT',
    message: 'Request timed out while querying coupons.',
    data: null,
    requestId: '93000000-0000-4000-8000-000000000008',
  },
};
