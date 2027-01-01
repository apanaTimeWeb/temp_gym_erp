// RESPONSIBILITY: 8-state offline mock scenario catalog for billing-usage-analytics (Rule 97, Gate 9).
// FLOW: Contract & unit tests -> assert deterministic coverage of all 8 canonical UI/backend states.

import { HttpStatus } from '@nestjs/common';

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
    httpStatus: HttpStatus.OK,
    description: 'Active subscription with metered usage rows, live tenant resource counts, and upgrade-request eligibility.',
  },
  EMPTY: {
    httpStatus: HttpStatus.OK,
    description: 'Active subscription with zero platform_usage_meters rows and empty usageHistory array (no fake points).',
  },
  VALIDATION_ERROR: {
    httpStatus: HttpStatus.BAD_REQUEST,
    description: 'Invalid planName outside STARTER | GROWTH | PRO | ENTERPRISE or malformed query format.',
  },
  UNAUTHORIZED: {
    httpStatus: HttpStatus.UNAUTHORIZED,
    description: 'Missing or unauthenticated actor rejected by controller/JwtAuthGuard.',
  },
  FORBIDDEN: {
    httpStatus: HttpStatus.FORBIDDEN,
    description: 'Non-ADMIN role denied by RolesGuard(UserRole.ADMIN).',
  },
  NOT_FOUND: {
    httpStatus: HttpStatus.NOT_FOUND,
    description: 'No active subscription or requested public plan tier unavailable.',
  },
  TIMEOUT: {
    httpStatus: HttpStatus.GATEWAY_TIMEOUT,
    description: 'Database statement_timeout enforced on MASTER_DB/TENANT_DB queries.',
  },
  SERVER_500: {
    httpStatus: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Unexpected DB error masked behind safe USAGE.QUERY.FAILED / USAGE.MUTATION.FAILED envelope.',
  },
};
