// RESPONSIBILITY: 8-state offline mock scenario catalog for dashboard-overview (Rule 97, Gate 9).
// FLOW: Contract & unit tests -> assert deterministic coverage of all 8 canonical UI/backend states.

import { HttpStatus } from '@nestjs/common';

export type DashboardMockScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'TIMEOUT'
  | 'SERVER_500';

export interface DashboardMockScenario {
  readonly httpStatus: number;
  readonly description: string;
}

export const DASHBOARD_OVERVIEW_MOCK_SCENARIOS: Readonly<Record<DashboardMockScenarioKey, DashboardMockScenario>> = {
  ACTIVE: {
    httpStatus: HttpStatus.OK,
    description: 'Populated KPIs, Rule 118 P&L totals, monthly trends, branch leaderboard, expiring queue, and alerts.',
  },
  EMPTY: {
    httpStatus: HttpStatus.OK,
    description: 'Tenant with zero members/payments/expenses/alerts returns honest zeros and empty arrays (no fake data).',
  },
  VALIDATION_ERROR: {
    httpStatus: HttpStatus.BAD_REQUEST,
    description: 'Invalid range, malformed/missing custom startDate/endDate, startDate > endDate, or span > 366 days.',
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
    description: 'Requested branchId does not exist inside authenticated tenant gym_id.',
  },
  TIMEOUT: {
    httpStatus: HttpStatus.GATEWAY_TIMEOUT,
    description: 'Database statement_timeout enforced on TENANT_DB analytics queries.',
  },
  SERVER_500: {
    httpStatus: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Unexpected DB failure masked behind safe DASHBOARD.QUERY.FAILED envelope.',
  },
};
