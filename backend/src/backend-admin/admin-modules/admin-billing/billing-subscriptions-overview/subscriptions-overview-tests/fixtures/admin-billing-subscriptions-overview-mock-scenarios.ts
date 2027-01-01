// RESPONSIBILITY: 8-state mock scenario catalog for offline unit/contract verification of billing-subscriptions-overview (Rule 49).
// FLOW: Unit/contract specs -> SUB_OVERVIEW_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

export type SubOverviewScenarioState =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

export interface SubOverviewMockScenario {
  readonly state: SubOverviewScenarioState;
  readonly httpStatus: number;
  readonly errorCode: string | null;
  readonly description: string;
}

export const SUB_OVERVIEW_MOCK_SCENARIOS: Readonly<Record<SubOverviewScenarioState, SubOverviewMockScenario>> = {
  ACTIVE: {
    state: 'ACTIVE',
    httpStatus: HttpStatus.OK,
    errorCode: null,
    description: 'Returns active subscription details, real KPIs, and toggles autoRenew.',
  },
  EMPTY: {
    state: 'EMPTY',
    httpStatus: HttpStatus.OK,
    errorCode: null,
    description: 'Active subscription with zero invoices and zero active branches returns 0 counts.',
  },
  UNAUTHORIZED: {
    state: 'UNAUTHORIZED',
    httpStatus: HttpStatus.UNAUTHORIZED,
    errorCode: 'SUB_OVERVIEW.AUTH.UNAUTHENTICATED',
    description: 'Missing or unverified authenticated actor.',
  },
  FORBIDDEN: {
    state: 'FORBIDDEN',
    httpStatus: HttpStatus.FORBIDDEN,
    errorCode: 'AUTH.FORBIDDEN',
    description: 'Caller role is not UserRole.ADMIN.',
  },
  NOT_FOUND: {
    state: 'NOT_FOUND',
    httpStatus: HttpStatus.NOT_FOUND,
    errorCode: 'SUB_OVERVIEW.NOT_FOUND',
    description: 'Caller gym has no active/trial/past_due SaaS subscription.',
  },
  VALIDATION_ERROR: {
    state: 'VALIDATION_ERROR',
    httpStatus: HttpStatus.BAD_REQUEST,
    errorCode: 'VALIDATION.ERROR',
    description: 'Invalid format query param or missing Idempotency-Key header.',
  },
  SERVER_500: {
    state: 'SERVER_500',
    httpStatus: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: 'SUB_OVERVIEW.QUERY.FAILED',
    description: 'Unexpected MASTER_DB or TENANT_DB failure mapped to safe sanitized 500 exception.',
  },
  TIMEOUT: {
    state: 'TIMEOUT',
    httpStatus: HttpStatus.GATEWAY_TIMEOUT,
    errorCode: 'SUB_OVERVIEW.MUTATION.FAILED',
    description: 'Statement timeout exceeded on overview query or toggle transaction.',
  },
};
