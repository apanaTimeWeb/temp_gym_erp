// RESPONSIBILITY: Canonical 8-state mock scenario catalog for standalone testing of billing-plans-catalog (Rules 0G, 113).
// FLOW: Unit tests & harness -> PLANS_MOCK_SCENARIOS -> deterministic envelope assertions.

import { HttpStatus } from '@nestjs/common';

import {
  PLANS_ERROR_CODES,
  PLANS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-constants/admin-billing-plans-catalog.constants';
import { MembershipPlanTier } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-repositories/membership-plan.entity';

import type { PlanWire } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-types/admin-billing-plans-catalog.types';

export type PlansScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

/** Synthetic plan fixture matching Rule 109 integer minor units + ISO-4217 currency. */
export const MOCK_PLAN_ITEM: PlanWire = {
  id: '90000000-0000-4000-8000-000000000001',
  code: 'ANNUAL_PRO',
  name: 'Annual Pro Fixture',
  description: 'All-access annual plan',
  tier: MembershipPlanTier.GOLD,
  currency: 'INR',
  durationDays: 30,
  price1MonthMinor: 200000,
  price3MonthMinor: 550000,
  price6MonthMinor: 1000000,
  price12MonthMinor: 1800000,
  joiningFeeMinor: 150000,
  price1Month: 200000,
  price3Month: 550000,
  price6Month: 1000000,
  price12Month: 1800000,
  joiningFee: 150000,
  features: ['All equipment access', 'Locker room'],
  isActive: true,
  freezeAllowed: true,
  ptSessionsIncluded: 2,
  taxRateBps: 1800,
  taxRate: 18,
};

/** All 8 mandatory standalone scenarios matching canonical ApiResponse<T> envelopes. */
export const PLANS_MOCK_SCENARIOS: Readonly<
  Record<PlansScenarioKey, Readonly<Record<string, unknown>>>
> = {
  ACTIVE: {
    success: true,
    message: PLANS_MESSAGES.LIST_LOADED,
    data: [MOCK_PLAN_ITEM],
    meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    requestId: '91000000-0000-4000-8000-000000000001',
  },
  EMPTY: {
    success: true,
    message: PLANS_MESSAGES.LIST_LOADED,
    data: [],
    meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false },
    requestId: '91000000-0000-4000-8000-000000000002',
  },
  UNAUTHORIZED: {
    success: false,
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: PLANS_ERROR_CODES.UNAUTHENTICATED,
    error: 'UNAUTHORIZED',
    message: PLANS_MESSAGES.ERR_UNAUTHENTICATED,
    data: null,
    requestId: '91000000-0000-4000-8000-000000000003',
  },
  FORBIDDEN: {
    success: false,
    statusCode: HttpStatus.FORBIDDEN,
    errorCode: 'AUTH.ROLE.FORBIDDEN',
    error: 'FORBIDDEN',
    message: 'Insufficient role permissions.',
    data: null,
    requestId: '91000000-0000-4000-8000-000000000004',
  },
  NOT_FOUND: {
    success: false,
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: PLANS_ERROR_CODES.NOT_FOUND,
    error: 'NOT_FOUND',
    message: PLANS_MESSAGES.ERR_NOT_FOUND,
    data: null,
    requestId: '91000000-0000-4000-8000-000000000005',
  },
  VALIDATION_ERROR: {
    success: false,
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: PLANS_ERROR_CODES.INVALID_CURRENCY,
    error: 'VALIDATION_ERROR',
    message: PLANS_MESSAGES.ERR_INVALID_CURRENCY,
    data: null,
    validationErrors: [{ field: 'currency', message: 'Invalid ISO-4217 code.' }],
    requestId: '91000000-0000-4000-8000-000000000006',
  },
  SERVER_500: {
    success: false,
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: PLANS_ERROR_CODES.QUERY_FAILED,
    error: 'INTERNAL_SERVER_ERROR',
    message: PLANS_MESSAGES.ERR_QUERY_FAILED,
    data: null,
    requestId: '91000000-0000-4000-8000-000000000007',
  },
  TIMEOUT: {
    success: false,
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    errorCode: 'INFRA.QUERY.TIMEOUT',
    error: 'TIMEOUT',
    message: 'Request timed out while querying membership plans.',
    data: null,
    requestId: '91000000-0000-4000-8000-000000000008',
  },
};
