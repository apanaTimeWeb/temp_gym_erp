// RESPONSIBILITY: 8-state offline mock scenario catalog for finance-plan-revenue-analytics (Rule 97, Gate 9).
// FLOW: Contract & unit tests -> assert deterministic coverage of all 8 canonical states.

export type PlanRevenueMockScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'TIMEOUT'
  | 'SERVER_500';

export interface PlanRevenueMockScenario {
  readonly httpStatus: number;
  readonly description: string;
}

export const PLAN_REVENUE_MOCK_SCENARIOS: Readonly<Record<PlanRevenueMockScenarioKey, PlanRevenueMockScenario>> = {
  ACTIVE: { httpStatus: 200, description: 'Plan rows with real revenue attribution, active subs, signups, and renewal rates.' },
  EMPTY: { httpStatus: 200, description: 'Tenant with zero plans or unmatched search returns empty array [].' },
  VALIDATION_ERROR: { httpStatus: 400, description: 'Invalid period/sortKey/sortDir/page/limit rejected.' },
  UNAUTHORIZED: { httpStatus: 401, description: 'Missing or unauthenticated actor rejected.' },
  FORBIDDEN: { httpStatus: 403, description: 'Non-ADMIN role denied by RolesGuard(UserRole.ADMIN).' },
  NOT_FOUND: { httpStatus: 404, description: 'Unmatched route or empty resource scope.' },
  TIMEOUT: { httpStatus: 504, description: 'Database statement_timeout enforced on TENANT_DB query.' },
  SERVER_500: { httpStatus: 500, description: 'Unexpected DB error masked behind safe PLAN_REVENUE.QUERY.FAILED.' },
};
