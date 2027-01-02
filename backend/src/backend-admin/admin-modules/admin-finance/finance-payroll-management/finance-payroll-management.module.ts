// RESPONSIBILITY: Registers query/command controllers, services, and split repositories for finance-payroll-management (Rules 0A.2, 0E).
// FLOW: AdminFinanceModule imports FinancePayrollManagementModule -> mounts /api/v1/admin/hr/payrolls*.

import { Module } from '@nestjs/common';

import { AdminFinancePayrollManagementCommandController } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-controllers/admin-finance-payroll-management-command.controller';
import { AdminFinancePayrollManagementQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-controllers/admin-finance-payroll-management-query.controller';
import { AdminFinancePayrollManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/admin-finance-payroll-management-read.repository';
import { AdminFinancePayrollManagementWriteRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/admin-finance-payroll-management-write.repository';
import { AdminFinancePayrollManagementCalculationService } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-services/admin-finance-payroll-management-calculation.service';
import { AdminFinancePayrollManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-services/admin-finance-payroll-management-orchestrator.service';
import { AdminFinancePayrollManagementQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-services/admin-finance-payroll-management-query.service';

/** Autonomous sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [
    AdminFinancePayrollManagementQueryController,
    AdminFinancePayrollManagementCommandController,
  ],
  providers: [
    AdminFinancePayrollManagementReadRepository,
    AdminFinancePayrollManagementWriteRepository,
    AdminFinancePayrollManagementQueryService,
    AdminFinancePayrollManagementCalculationService,
    AdminFinancePayrollManagementOrchestratorService,
  ],
})
export class FinancePayrollManagementModule {}
