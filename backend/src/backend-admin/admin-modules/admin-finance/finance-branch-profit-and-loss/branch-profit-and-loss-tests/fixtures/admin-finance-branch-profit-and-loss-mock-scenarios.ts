// RESPONSIBILITY: 8-state offline mock scenario catalog for finance-branch-profit-and-loss (Rule 97, Gate 9).
// FLOW: Contract & unit tests -> assert deterministic coverage of all 8 canonical states.

export type BranchPnlMockScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'TIMEOUT'
  | 'SERVER_500';

export interface BranchPnlMockScenario {
  readonly httpStatus: number;
  readonly description: string;
}

export const BRANCH_PNL_MOCK_SCENARIOS: Readonly<Record<BranchPnlMockScenarioKey, BranchPnlMockScenario>> = {
  ACTIVE: { httpStatus: 200, description: 'Multiple branches with real Rule 118 P&L totals and category breakdowns.' },
  EMPTY: { httpStatus: 200, description: 'Tenant with zero branches or filtered-out status returns empty array [].' },
  VALIDATION_ERROR: { httpStatus: 400, description: 'Invalid period/status/sortKey/sortDir rejected by ValidationPipe.' },
  UNAUTHORIZED: { httpStatus: 401, description: 'Missing or unauthenticated actor rejected by controller/JwtAuthGuard.' },
  FORBIDDEN: { httpStatus: 403, description: 'Non-ADMIN role denied by RolesGuard(UserRole.ADMIN).' },
  NOT_FOUND: { httpStatus: 404, description: 'Unmatched route or empty resource scope.' },
  TIMEOUT: { httpStatus: 504, description: 'Database statement_timeout enforced on TENANT_DB query.' },
  SERVER_500: { httpStatus: 500, description: 'Unexpected DB failure masked behind safe BRANCH_PNL.QUERY.FAILED envelope.' },
};
