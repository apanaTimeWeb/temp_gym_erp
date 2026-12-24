// RESPONSIBILITY: 8-state offline mock scenario catalog for finance-payroll-report (Rule 97, Gate 9).
// FLOW: Contract & unit tests -> assert deterministic coverage of all 8 canonical states.

export type PayrollReportMockScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'TIMEOUT'
  | 'SERVER_500';

export interface PayrollReportMockScenario {
  readonly httpStatus: number;
  readonly description: string;
}

export const PAYROLL_REPORT_MOCK_SCENARIOS: Readonly<Record<PayrollReportMockScenarioKey, PayrollReportMockScenario>> = {
  ACTIVE: { httpStatus: 200, description: 'Payroll summary rows with real staff count, payroll totals, and disbursed advances.' },
  EMPTY: { httpStatus: 200, description: 'Tenant with zero branches or zero payroll activity returns honest zeros/empty array.' },
  VALIDATION_ERROR: { httpStatus: 400, description: 'Invalid from/to dates, from > to, or span > 366 days rejected.' },
  UNAUTHORIZED: { httpStatus: 401, description: 'Missing or unauthenticated actor rejected by controller/JwtAuthGuard.' },
  FORBIDDEN: { httpStatus: 403, description: 'Non-ADMIN role denied by RolesGuard(UserRole.ADMIN).' },
  NOT_FOUND: { httpStatus: 404, description: 'Requested branchId does not exist inside authenticated tenant.' },
  TIMEOUT: { httpStatus: 504, description: 'Database statement_timeout enforced on TENANT_DB queries.' },
  SERVER_500: { httpStatus: 500, description: 'Unexpected DB failure masked behind safe PAYROLL_REPORT.QUERY.FAILED envelope.' },
};
