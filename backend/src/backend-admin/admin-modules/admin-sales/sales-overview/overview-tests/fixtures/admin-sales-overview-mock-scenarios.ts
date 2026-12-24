// RESPONSIBILITY: Complete 8-state mock scenario catalog for sales-overview tests (Rules 109, 118).
// FLOW: Unit/contract specs -> deterministic offline fixtures (zero production imports, zero E2E/Selenium).

import { SalesOverviewDateRange } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-constants/admin-sales-overview.constants';

export const FIXTURE_GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const FIXTURE_BRANCH_ID = '11111111-1111-4111-8111-111111111111';
export const FIXTURE_ADMIN_USER_ID = '99999999-9999-4999-8999-999999999999';
export const FIXTURE_REF_SRC_ID = '66666666-6666-4666-8666-666666666661';

export const SALES_OVERVIEW_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: 200,
    success: true,
    data: {
      monthlyRevenue: [{ date: '2026-10-01', revenue: 450000, newMembers: 3, revenueMinor: '450000', currency: 'INR' }],
      currency: 'INR',
      hasMixedCurrencies: false,
      currencyTotals: [{ currency: 'INR', revenueMinor: '450000', transactionCount: 2 }],
      range: SalesOverviewDateRange.THIS_MONTH,
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      timezone: 'Asia/Kolkata',
      granularity: 'DAY',
    },
  },
  EMPTY: {
    statusCode: 200,
    success: true,
    data: {
      monthlyRevenue: [],
      currency: 'INR',
      hasMixedCurrencies: false,
      currencyTotals: [],
      range: SalesOverviewDateRange.THIS_MONTH,
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      timezone: 'Asia/Kolkata',
      granularity: 'DAY',
    },
  },
  UNAUTHORIZED: { statusCode: 401, success: false, data: null, errorCode: 'SALES_OVERVIEW.AUTH.UNAUTHENTICATED' },
  FORBIDDEN: { statusCode: 403, success: false, data: null, errorCode: 'COMMON.AUTH.FORBIDDEN' },
  NOT_FOUND: { statusCode: 404, success: false, data: null, errorCode: 'SALES_OVERVIEW.BRANCH.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: 400, success: false, data: null, errorCode: 'SALES_OVERVIEW.RANGE.INVALID' },
  SERVER_500: { statusCode: 500, success: false, data: null, errorCode: 'SALES_OVERVIEW.QUERY.FAILED' },
  TIMEOUT: { statusCode: 504, success: false, data: null, errorCode: 'COMMON.TIMEOUT.REQUEST' },
} as const;
