// RESPONSIBILITY: Registers controllers, services, and repositories for hr-staff-management (Rules 0A.2, 0E).
// FLOW: AdminHrModule imports HrStaffManagementModule -> mounts /api/v1/admin/hr/staff*.

import { Module } from '@nestjs/common';

import { AdminHrStaffManagementCommandController } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-controllers/admin-hr-staff-management-command.controller';
import { AdminHrStaffManagementQueryController } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-controllers/admin-hr-staff-management-query.controller';
import { AdminHrStaffManagementReadRepository } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/admin-hr-staff-management-read.repository';
import { AdminHrStaffManagementWriteRepository } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/admin-hr-staff-management-write.repository';
import { AdminHrStaffManagementAuthAccountService } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-services/admin-hr-staff-management-auth-account.service';
import { AdminHrStaffManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-services/admin-hr-staff-management-orchestrator.service';
import { AdminHrStaffManagementQueryService } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-services/admin-hr-staff-management-query.service';

/** Autonomous sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [AdminHrStaffManagementQueryController, AdminHrStaffManagementCommandController],
  providers: [
    AdminHrStaffManagementReadRepository,
    AdminHrStaffManagementWriteRepository,
    AdminHrStaffManagementAuthAccountService,
    AdminHrStaffManagementQueryService,
    AdminHrStaffManagementOrchestratorService,
  ],
})
export class HrStaffManagementModule {}
