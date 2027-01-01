// RESPONSIBILITY: Deterministic 8-state offline mock catalog for billing-plans-management tests (Rule 0G-D / Gate 11).
// FLOW: Unit & Contract tests -> PLANS_MOCK_SCENARIOS -> verifies exact ApiSuccess / ApiFailure envelope shapes.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_PLANS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-constants/superadmin-billing-plans-management.constants';

import type {
  PlanBusinessControlsWirePayload,
  PlanWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-types/superadmin-billing-plans-management.types';

const SAMPLE_PLAN: PlanWireItem = {
  id: '11111111-1111-4111-8111-111111111121',
  name: 'Pro Plan',
  priceMonthly: 1999900,
  priceAnnual: 19999000,
  maxMembers: 800,
  maxStaff: 30,
  dbLimitGb: 25,
  binaryLimitGb: 75,
  features: ['Core App', 'Reports'],
  activeTenants: 4,
  isPublic: true,
  trialDays: 14,
  setupFee: 499900,
  currency: 'INR',
  maxBranches: 3,
  isArchived: false,
};

const EMPTY_CONTROLS: PlanBusinessControlsWirePayload = {
  plans: [],
  versions: [],
  addons: [],
  migration: {
    from: 'None',
    to: 'None',
    tenants: 0,
    monthlyChange: 0,
    currency: 'INR',
    limitConflicts: 0,
  },
};

/** Standard 8-state offline mock catalog matching ApiSuccess / ApiFailure envelopes strictly. */
export const PLANS_MOCK_SCENARIOS = {
  success: {
    success: true as const,
    message: 'Plans loaded.',
    data: [SAMPLE_PLAN],
    requestId: '00000000-0000-4000-8000-000000000201',
  },
  empty: {
    success: true as const,
    message: 'Plans loaded.',
    data: [] as PlanWireItem[],
    requestId: '00000000-0000-4000-8000-000000000202',
  },
  controlsEmpty: {
    success: true as const,
    message: 'Business controls loaded.',
    data: EMPTY_CONTROLS,
    requestId: '00000000-0000-4000-8000-000000000203',
  },
  validationError: {
    success: false as const,
    message: 'Validation failed.',
    data: null,
    error: ERROR_CATEGORIES.VALIDATION_ERROR,
    errorCode: SUPERADMIN_PLANS_ERROR_CODES.INVALID_PAYLOAD,
    statusCode: HttpStatus.BAD_REQUEST,
    requestId: '00000000-0000-4000-8000-000000000204',
    validationErrors: [{ field: 'priceMonthly', message: 'priceMonthly must be non-negative.' }],
  },
  unauthorized: {
    success: false as const,
    message: 'Authentication required.',
    data: null,
    error: ERROR_CATEGORIES.UNAUTHORIZED,
    errorCode: SUPERADMIN_PLANS_ERROR_CODES.UNAUTHENTICATED,
    statusCode: HttpStatus.UNAUTHORIZED,
    requestId: '00000000-0000-4000-8000-000000000205',
  },
  conflictActiveTenants: {
    success: false as const,
    message: 'Cannot delete a plan with active subscriptions. Archive it instead.',
    data: null,
    error: ERROR_CATEGORIES.CONFLICT,
    errorCode: SUPERADMIN_PLANS_ERROR_CODES.HAS_ACTIVE_TENANTS,
    statusCode: HttpStatus.CONFLICT,
    requestId: '00000000-0000-4000-8000-000000000206',
  },
  notFound: {
    success: false as const,
    message: 'Subscription plan not found.',
    data: null,
    error: ERROR_CATEGORIES.NOT_FOUND,
    errorCode: SUPERADMIN_PLANS_ERROR_CODES.NOT_FOUND,
    statusCode: HttpStatus.NOT_FOUND,
    requestId: '00000000-0000-4000-8000-000000000207',
  },
  serverError: {
    success: false as const,
    message: 'Internal server error.',
    data: null,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR',
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    requestId: '00000000-0000-4000-8000-000000000208',
  },
} as const;
