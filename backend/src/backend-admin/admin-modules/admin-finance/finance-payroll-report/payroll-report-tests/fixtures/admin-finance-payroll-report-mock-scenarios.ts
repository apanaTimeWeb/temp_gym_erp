// RESPONSIBILITY: 8-state offline mock scenario catalog for finance-payroll-report (Rule 97, Gate 9).
// FLOW: Contract & unit tests -> assert deterministic coverage of all 8 canonical states.

import { HttpStatus } from '@nestjs/common';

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
  ACTIVE: { httpStatus: HttpStatus.OK, description: 'Payroll summary rows with real staff count, payroll totals, and disbursed advances.' },
  EMPTY: { httpStatus: HttpStatus.OK, description: 'Tenant with zero branches or zero payroll activity returns honest zeros/empty array.' },
  VALIDATION_ERROR: { httpStatus: HttpStatus.BAD_REQUEST, description: 'Invalid from/to dates, from > to, or span > 366 days rejected.' },
  UNAUTHORIZED: { httpStatus: HttpStatus.UNAUTHORIZED, description: 'Missing or unauthenticated actor rejected by controller/JwtAuthGuard.' },
  FORBIDDEN: { httpStatus: HttpStatus.FORBIDDEN, description: 'Non-ADMIN role denied by RolesGuard(UserRole.ADMIN).' },
  NOT_FOUND: { httpStatus: HttpStatus.NOT_FOUND, description: 'Requested branchId does not exist inside authenticated tenant.' },
  TIMEOUT: { httpStatus: HttpStatus.GATEWAY_TIMEOUT, description: 'Database statement_timeout enforced on TENANT_DB queries.' },
  SERVER_500: { httpStatus: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Unexpected DB failure masked behind safe PAYROLL_REPORT.QUERY.FAILED envelope.' },
};
