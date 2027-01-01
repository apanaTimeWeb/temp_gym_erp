// RESPONSIBILITY: Feature NestJS module for admin-finance/finance-payroll-report (strict read-only; zero exports).
// FLOW: AdminFinanceModule imports FinancePayrollReportModule.

import { Module } from '@nestjs/common';

import { AdminFinancePayrollReportQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-controllers/admin-finance-payroll-report-query.controller';
import { AdminFinancePayrollReportReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-repositories/admin-finance-payroll-report-read.repository';
import { AdminFinancePayrollReportQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-services/admin-finance-payroll-report-query.service';

/** Autonomous read-only payroll report module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminFinancePayrollReportQueryController],
  providers: [
    AdminFinancePayrollReportReadRepository,
    AdminFinancePayrollReportQueryService,
  ],
})
export class FinancePayrollReportModule {}
