// RESPONSIBILITY: Pure domain aggregator composing autonomous admin-finance sub-modules (Rule 0A.2).
// FLOW: BackendAdminModule -> AdminFinanceModule -> 13 autonomous admin-finance sub-modules.

import { Module } from '@nestjs/common';

import { FinanceBranchProfitAndLossModule } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/finance-branch-profit-and-loss.module';
import { FinanceExpensesModule } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/finance-expenses.module';
import { FinancePaymentsModule } from '@/backend-admin/admin-modules/admin-finance/finance-payments/finance-payments.module';
import { FinancePayoutsManagementModule } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/finance-payouts-management.module';
import { FinancePayrollManagementModule } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/finance-payroll-management.module';
import { FinancePayrollReportModule } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/finance-payroll-report.module';
import { FinancePlanRevenueAnalyticsModule } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/finance-plan-revenue-analytics.module';
import { FinanceProfitAndLossReportModule } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/finance-profit-and-loss-report.module';
import { FinanceRevenueReportModule } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/finance-revenue-report.module';
import { FinanceSalaryAdvanceManagementModule } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/finance-salary-advance-management.module';
import { FinanceStaffDuesManagementModule } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/finance-staff-dues-management.module';
import { FinanceStaffLedgerManagementModule } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/finance-staff-ledger-management.module';
import { FinanceSummaryModule } from '@/backend-admin/admin-modules/admin-finance/finance-summary/finance-summary.module';

/** Pure aggregator module — zero controllers, services, repositories, or DTOs at domain root. */
@Module({
  imports: [
    FinanceStaffLedgerManagementModule,
    FinancePaymentsModule,
    FinanceExpensesModule,
    FinancePayoutsManagementModule,
    FinancePayrollManagementModule,
    FinanceSalaryAdvanceManagementModule,
    FinanceStaffDuesManagementModule,
    FinanceBranchProfitAndLossModule,
    FinancePayrollReportModule,
    FinancePlanRevenueAnalyticsModule,
    FinanceProfitAndLossReportModule,
    FinanceRevenueReportModule,
    FinanceSummaryModule,
  ],
  exports: [
    FinanceStaffLedgerManagementModule,
    FinancePaymentsModule,
    FinanceExpensesModule,
    FinancePayoutsManagementModule,
    FinancePayrollManagementModule,
    FinanceSalaryAdvanceManagementModule,
    FinanceStaffDuesManagementModule,
    FinanceBranchProfitAndLossModule,
    FinancePayrollReportModule,
    FinancePlanRevenueAnalyticsModule,
    FinanceProfitAndLossReportModule,
    FinanceRevenueReportModule,
    FinanceSummaryModule,
  ],
})
export class AdminFinanceModule {}
