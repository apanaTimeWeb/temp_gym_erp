// RESPONSIBILITY: 8-state mock scenario catalog for offline unit/contract verification of billing-subscription-plans (Rule 49).
// FLOW: Unit/contract specs -> SUB_PLANS_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

export type SubPlansScenarioState =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

export interface SubPlansMockScenario {
  readonly state: SubPlansScenarioState;
  readonly httpStatus: number;
  readonly errorCode: string | null;
  readonly description: string;
}

export const SUB_PLANS_MOCK_SCENARIOS: Readonly<Record<SubPlansScenarioState, SubPlansMockScenario>> = {
  ACTIVE: {
    state: 'ACTIVE',
    httpStatus: HttpStatus.OK,
    errorCode: null,
    description: 'Returns active public SaaS plans with isCurrent flag and accepts upgradePlan requests.',
  },
  EMPTY: {
    state: 'EMPTY',
    httpStatus: HttpStatus.OK,
    errorCode: null,
    description: 'Returns empty plan array when no public active plans exist.',
  },
  UNAUTHORIZED: {
    state: 'UNAUTHORIZED',
    httpStatus: HttpStatus.UNAUTHORIZED,
    errorCode: 'SUB_PLANS.AUTH.UNAUTHENTICATED',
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
    errorCode: 'SUB_PLANS.NOT_FOUND',
    description: 'Requested planId does not exist or is inactive/non-public.',
  },
  VALIDATION_ERROR: {
    state: 'VALIDATION_ERROR',
    httpStatus: HttpStatus.BAD_REQUEST,
    errorCode: 'SUB_PLANS.ID.INVALID',
    description: 'Non-UUID planId submitted on upgradePlan.',
  },
  SERVER_500: {
    state: 'SERVER_500',
    httpStatus: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: 'SUB_PLANS.QUERY.FAILED',
    description: 'Unexpected MASTER_DB failure mapped to safe sanitized 500 exception.',
  },
  TIMEOUT: {
    state: 'TIMEOUT',
    httpStatus: HttpStatus.GATEWAY_TIMEOUT,
    errorCode: 'SUB_PLANS.MUTATION.FAILED',
    description: 'Statement timeout exceeded on plan list or upgrade request transaction.',
  },
};
