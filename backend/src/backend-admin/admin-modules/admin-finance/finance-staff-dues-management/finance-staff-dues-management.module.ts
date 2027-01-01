// RESPONSIBILITY: Registers command controller, orchestrator, and split repositories for finance-staff-dues-management (Rules 0A.2, 0E).
// FLOW: AdminFinanceModule imports FinanceStaffDuesManagementModule -> mounts POST /api/v1/admin/hr/dues/pay.

import { Module } from '@nestjs/common';

import { AdminFinanceStaffDuesManagementCommandController } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-controllers/admin-finance-staff-dues-management-command.controller';
import { AdminFinanceStaffDuesManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-repositories/admin-finance-staff-dues-management-read.repository';
import { AdminFinanceStaffDuesManagementWriteRepository } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-repositories/admin-finance-staff-dues-management-write.repository';
import { AdminFinanceStaffDuesManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-services/admin-finance-staff-dues-management-orchestrator.service';

/** Autonomous sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [AdminFinanceStaffDuesManagementCommandController],
  providers: [
    AdminFinanceStaffDuesManagementReadRepository,
    AdminFinanceStaffDuesManagementWriteRepository,
    AdminFinanceStaffDuesManagementOrchestratorService,
  ],
})
export class FinanceStaffDuesManagementModule {}
