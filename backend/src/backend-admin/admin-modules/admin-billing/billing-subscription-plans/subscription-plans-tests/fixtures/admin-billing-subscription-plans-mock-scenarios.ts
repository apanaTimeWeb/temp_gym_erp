// RESPONSIBILITY: 8-state mock scenario catalog for offline unit/contract verification of billing-subscription-plans (Rule 49).
// FLOW: Unit/contract specs -> SUB_PLANS_MOCK_SCENARIOS.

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
    httpStatus: 200,
    errorCode: null,
    description: 'Returns active public SaaS plans with isCurrent flag and accepts upgradePlan requests.',
  },
  EMPTY: {
    state: 'EMPTY',
    httpStatus: 200,
    errorCode: null,
    description: 'Returns empty plan array when no public active plans exist.',
  },
  UNAUTHORIZED: {
    state: 'UNAUTHORIZED',
    httpStatus: 401,
    errorCode: 'SUB_PLANS.AUTH.UNAUTHENTICATED',
    description: 'Missing or unverified authenticated actor.',
  },
  FORBIDDEN: {
    state: 'FORBIDDEN',
    httpStatus: 403,
    errorCode: 'AUTH.FORBIDDEN',
    description: 'Caller role is not UserRole.ADMIN.',
  },
  NOT_FOUND: {
    state: 'NOT_FOUND',
    httpStatus: 404,
    errorCode: 'SUB_PLANS.NOT_FOUND',
    description: 'Requested planId does not exist or is inactive/non-public.',
  },
  VALIDATION_ERROR: {
    state: 'VALIDATION_ERROR',
    httpStatus: 400,
    errorCode: 'SUB_PLANS.ID.INVALID',
    description: 'Non-UUID planId submitted on upgradePlan.',
  },
  SERVER_500: {
    state: 'SERVER_500',
    httpStatus: 500,
    errorCode: 'SUB_PLANS.QUERY.FAILED',
    description: 'Unexpected MASTER_DB failure mapped to safe sanitized 500 exception.',
  },
  TIMEOUT: {
    state: 'TIMEOUT',
    httpStatus: 504,
    errorCode: 'SUB_PLANS.MUTATION.FAILED',
    description: 'Statement timeout exceeded on plan list or upgrade request transaction.',
  },
};
