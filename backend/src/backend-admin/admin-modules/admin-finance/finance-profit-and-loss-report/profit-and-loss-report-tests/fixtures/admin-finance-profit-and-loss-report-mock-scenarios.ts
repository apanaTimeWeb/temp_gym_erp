// RESPONSIBILITY: 8-state offline mock scenario catalog for finance-profit-and-loss-report (Rule 97, Gate 9).
// FLOW: Contract & unit tests -> assert deterministic coverage of all 8 canonical states.

export type PnLReportMockScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'TIMEOUT'
  | 'SERVER_500';

export interface PnLReportMockScenario {
  readonly httpStatus: number;
  readonly description: string;
}

export const PNL_REPORT_MOCK_SCENARIOS: Readonly<Record<PnLReportMockScenarioKey, PnLReportMockScenario>> = {
  ACTIVE: { httpStatus: 200, description: 'P&L summary rows and KPI rollups with Rule 118 parity.' },
  EMPTY: { httpStatus: 200, description: 'Tenant with zero branches/activity returns empty pnlSummary and zero KPIs.' },
  VALIDATION_ERROR: { httpStatus: 400, description: 'Invalid from/to dates, from > to, or span > 366 days.' },
  UNAUTHORIZED: { httpStatus: 401, description: 'Missing or unauthenticated actor rejected.' },
  FORBIDDEN: { httpStatus: 403, description: 'Non-ADMIN role denied by RolesGuard(UserRole.ADMIN).' },
  NOT_FOUND: { httpStatus: 404, description: 'Requested branchId not found inside authenticated tenant.' },
  TIMEOUT: { httpStatus: 504, description: 'Database statement_timeout enforced on TENANT_DB queries.' },
  SERVER_500: { httpStatus: 500, description: 'Unexpected DB error masked behind safe PNL_REPORT.QUERY.FAILED.' },
};
