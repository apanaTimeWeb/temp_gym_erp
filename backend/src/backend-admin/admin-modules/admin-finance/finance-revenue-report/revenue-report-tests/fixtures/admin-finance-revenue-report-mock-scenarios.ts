// RESPONSIBILITY: 8-state offline mock scenario catalog for finance-revenue-report (Rule 97, Gate 9).
// FLOW: Contract & unit tests -> assert deterministic coverage of all 8 canonical states.

export type RevenueReportMockScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'TIMEOUT'
  | 'SERVER_500';

export interface RevenueReportMockScenario {
  readonly httpStatus: number;
  readonly description: string;
}

export const REVENUE_REPORT_MOCK_SCENARIOS: Readonly<Record<RevenueReportMockScenarioKey, RevenueReportMockScenario>> = {
  ACTIVE: { httpStatus: 200, description: 'Full revenue report with Rule 118 method/refund/expense parity.' },
  EMPTY: { httpStatus: 200, description: 'Tenant with zero rows returns honest empty arrays and zero KPIs.' },
  VALIDATION_ERROR: { httpStatus: 400, description: 'Invalid from/to dates, from > to, or span > 366 days.' },
  UNAUTHORIZED: { httpStatus: 401, description: 'Missing or unauthenticated actor rejected.' },
  FORBIDDEN: { httpStatus: 403, description: 'Non-ADMIN role denied by RolesGuard(UserRole.ADMIN).' },
  NOT_FOUND: { httpStatus: 404, description: 'Requested branchId not found inside authenticated tenant.' },
  TIMEOUT: { httpStatus: 504, description: 'Database statement_timeout enforced on TENANT_DB queries.' },
  SERVER_500: { httpStatus: 500, description: 'Unexpected DB error masked behind safe REV_REPORT.QUERY.FAILED.' },
};
