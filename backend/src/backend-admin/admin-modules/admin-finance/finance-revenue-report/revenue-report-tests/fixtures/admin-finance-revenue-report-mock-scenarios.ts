// RESPONSIBILITY: 8-state offline mock scenario catalog for finance-revenue-report (Rule 97, Gate 9).
// FLOW: Contract & unit tests -> assert deterministic coverage of all 8 canonical states.

import { HttpStatus } from '@nestjs/common';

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
  ACTIVE: { httpStatus: HttpStatus.OK, description: 'Full revenue report with Rule 118 method/refund/expense parity.' },
  EMPTY: { httpStatus: HttpStatus.OK, description: 'Tenant with zero rows returns honest empty arrays and zero KPIs.' },
  VALIDATION_ERROR: { httpStatus: HttpStatus.BAD_REQUEST, description: 'Invalid from/to dates, from > to, or span > 366 days.' },
  UNAUTHORIZED: { httpStatus: HttpStatus.UNAUTHORIZED, description: 'Missing or unauthenticated actor rejected.' },
  FORBIDDEN: { httpStatus: HttpStatus.FORBIDDEN, description: 'Non-ADMIN role denied by RolesGuard(UserRole.ADMIN).' },
  NOT_FOUND: { httpStatus: HttpStatus.NOT_FOUND, description: 'Requested branchId not found inside authenticated tenant.' },
  TIMEOUT: { httpStatus: HttpStatus.GATEWAY_TIMEOUT, description: 'Database statement_timeout enforced on TENANT_DB queries.' },
  SERVER_500: { httpStatus: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Unexpected DB error masked behind safe REV_REPORT.QUERY.FAILED.' },
};
