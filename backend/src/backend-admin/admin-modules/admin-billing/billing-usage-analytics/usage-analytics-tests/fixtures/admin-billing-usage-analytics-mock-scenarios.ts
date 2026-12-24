// RESPONSIBILITY: 8-state offline mock scenario catalog for billing-usage-analytics (Rule 97, Gate 9).
// FLOW: Contract & unit tests -> assert deterministic coverage of all 8 canonical UI/backend states.

export type UsageMockScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'TIMEOUT'
  | 'SERVER_500';

export interface UsageMockScenario {
  readonly httpStatus: number;
  readonly description: string;
}

export const USAGE_ANALYTICS_MOCK_SCENARIOS: Readonly<Record<UsageMockScenarioKey, UsageMockScenario>> = {
  ACTIVE: {
    httpStatus: 200,
    description: 'Active subscription with metered usage rows, live tenant resource counts, and upgrade-request eligibility.',
  },
  EMPTY: {
    httpStatus: 200,
    description: 'Active subscription with zero platform_usage_meters rows and empty usageHistory array (no fake points).',
  },
  VALIDATION_ERROR: {
    httpStatus: 400,
    description: 'Invalid planName outside STARTER | GROWTH | PRO | ENTERPRISE or malformed query format.',
  },
  UNAUTHORIZED: {
    httpStatus: 401,
    description: 'Missing or unauthenticated actor rejected by controller/JwtAuthGuard.',
  },
  FORBIDDEN: {
    httpStatus: 403,
    description: 'Non-ADMIN role denied by RolesGuard(UserRole.ADMIN).',
  },
  NOT_FOUND: {
    httpStatus: 404,
    description: 'No active subscription or requested public plan tier unavailable.',
  },
  TIMEOUT: {
    httpStatus: 504,
    description: 'Database statement_timeout enforced on MASTER_DB/TENANT_DB queries.',
  },
  SERVER_500: {
    httpStatus: 500,
    description: 'Unexpected DB error masked behind safe USAGE.QUERY.FAILED / USAGE.MUTATION.FAILED envelope.',
  },
};
