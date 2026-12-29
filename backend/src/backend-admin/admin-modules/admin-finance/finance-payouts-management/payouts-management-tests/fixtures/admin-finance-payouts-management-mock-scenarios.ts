// RESPONSIBILITY: Complete 8-state mock scenario catalog for finance-payouts-management tests (Rules 109, 118).
// FLOW: Unit/contract specs -> deterministic offline fixtures (zero production imports, zero E2E/Selenium).

import { HttpStatus } from '@nestjs/common';

import { PayoutStatus } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-repositories/payout.entity';

import type {
  PayoutsKpiWire,
  PayoutWire,
  PnLEntryWire,
  RawPayoutRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-types/admin-finance-payouts-management.types';

export const FIXTURE_GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const FIXTURE_BRANCH_ID = '11111111-1111-4111-8111-111111111111';
export const FIXTURE_PAYOUT_ID = '66666666-6666-4666-8666-666666666661';
export const FIXTURE_ADMIN_USER_ID = '99999999-9999-4999-8999-999999999999';

export const MOCK_RAW_PAYOUT_ROW: RawPayoutRow = {
  id: FIXTURE_PAYOUT_ID,
  branch_id: FIXTURE_BRANCH_ID,
  branch_name: 'Andheri East',
  recipient_name: 'Andheri East Operating Account',
  period_month: '2026-12',
  amount_minor: 30150000,
  gross_revenue_minor: '45000000',
  staff_payroll_minor: '9000000',
  operational_expenses_minor: '4500000',
  platform_fee_minor: '1350000',
  net_profit_minor: '30150000',
  currency: 'INR',
  status: PayoutStatus.PAID,
  reference_code: 'PO-2026-12-001',
  paid_at: '2026-12-20T12:00:00.000Z',
  approved_by_user_id: FIXTURE_ADMIN_USER_ID,
  approved_at: '2026-12-19T09:00:00.000Z',
  rejection_reason: null,
};

export const MOCK_PAYOUT_WIRE: PayoutWire = {
  id: FIXTURE_PAYOUT_ID,
  branchId: FIXTURE_BRANCH_ID,
  gymId: FIXTURE_BRANCH_ID,
  branchName: 'Andheri East',
  gymName: 'Andheri East',
  recipientName: 'Andheri East Operating Account',
  month: '2026-12',
  amountMinor: 30150000,
  grossRevenue: 45000000,
  grossRevenueMinor: '45000000',
  staffPayroll: 9000000,
  staffPayrollMinor: '9000000',
  operationalExpenses: 4500000,
  operationalExpensesMinor: '4500000',
  platformFee: 1350000,
  platformFeeMinor: '1350000',
  netProfit: 30150000,
  netProfitMinor: '30150000',
  currency: 'INR',
  payoutStatus: PayoutStatus.PAID,
  referenceCode: 'PO-2026-12-001',
  paidOn: '2026-12-20T12:00:00.000Z',
  approvedBy: FIXTURE_ADMIN_USER_ID,
  approvedAt: '2026-12-19T09:00:00.000Z',
  rejectionReason: null,
};

export const MOCK_PNL_WIRE: PnLEntryWire = {
  branchId: FIXTURE_BRANCH_ID,
  gymId: FIXTURE_BRANCH_ID,
  branchName: 'Andheri East',
  gymName: 'Andheri East',
  month: '2026-12',
  currency: 'INR',
  revenue: 590000,
  revenueMinor: '590000',
  cogs: 0,
  grossProfit: 590000,
  grossProfitMinor: '590000',
  staffCost: 200000,
  staffCostMinor: '200000',
  rentUtilities: 100000,
  marketing: 25000,
  miscExpenses: 15000,
  ebitda: 250000,
  ebitdaMinor: '250000',
  tax: 90000,
  taxMinor: '90000',
  netProfit: 160000,
  netProfitMinor: '160000',
};

export const MOCK_KPI_WIRE: PayoutsKpiWire = {
  totalNetProfit: 30150000,
  totalNetProfitMinor: '30150000',
  totalGrossRevenue: 45000000,
  totalGrossRevenueMinor: '45000000',
  totalExpenses: 14850000,
  totalExpensesMinor: '14850000',
  pendingPayouts: 1,
  currency: 'INR',
  hasMixedCurrencies: false,
};

export const PAYOUTS_MOCK_SCENARIOS = {
  ACTIVE: { statusCode: HttpStatus.OK, success: true, data: [MOCK_PAYOUT_WIRE] },
  EMPTY: { statusCode: HttpStatus.OK, success: true, data: [] as PayoutWire[] },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, data: null, errorCode: 'PAYOUTS.AUTH.UNAUTHENTICATED' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, data: null, errorCode: 'COMMON.AUTH.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, data: null, errorCode: 'PAYOUTS.RECORD.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, data: null, errorCode: 'PAYOUTS.ID.INVALID' },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, data: null, errorCode: 'PAYOUTS.QUERY.FAILED' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, data: null, errorCode: 'COMMON.TIMEOUT.REQUEST' },
} as const;
