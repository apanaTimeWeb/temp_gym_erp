// RESPONSIBILITY: Registers command controller, orchestrator, and split repositories for finance-salary-advance-management (Rules 0A.2, 0E).
// FLOW: AdminFinanceModule imports FinanceSalaryAdvanceManagementModule -> mounts POST /api/v1/admin/hr/advances.

import { Module } from '@nestjs/common';

import { AdminFinanceSalaryAdvanceManagementCommandController } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-controllers/admin-finance-salary-advance-management-command.controller';
import { AdminFinanceSalaryAdvanceManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-repositories/admin-finance-salary-advance-management-read.repository';
import { AdminFinanceSalaryAdvanceManagementWriteRepository } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-repositories/admin-finance-salary-advance-management-write.repository';
import { AdminFinanceSalaryAdvanceManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-services/admin-finance-salary-advance-management-orchestrator.service';

/** Autonomous sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [AdminFinanceSalaryAdvanceManagementCommandController],
  providers: [
    AdminFinanceSalaryAdvanceManagementReadRepository,
    AdminFinanceSalaryAdvanceManagementWriteRepository,
    AdminFinanceSalaryAdvanceManagementOrchestratorService,
  ],
})
export class FinanceSalaryAdvanceManagementModule {}
