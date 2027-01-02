// RESPONSIBILITY: Autonomous NestJS module registering staff-directory controllers, services, and repos (Rules 0A.2, 0E).
// FLOW: ManagerStaffHrModule imports StaffDirectoryModule -> mounts /api/v1/manager/hr/staff*.

import { Module } from '@nestjs/common';

import { ManagerStaffDirectoryCommandController } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-controllers/manager-staff-directory-command.controller';
import { ManagerStaffDirectoryQueryController } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-controllers/manager-staff-directory-query.controller';
import { ManagerStaffDirectoryReadRepository } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-repositories/manager-staff-directory-read.repository';
import { ManagerStaffDirectoryWriteRepository } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-repositories/manager-staff-directory-write.repository';
import { ManagerStaffDirectoryAuthAccountService } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-services/manager-staff-directory-auth-account.service';
import { ManagerStaffDirectoryOrchestratorService } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-services/manager-staff-directory-orchestrator.service';
import { ManagerStaffDirectoryQueryService } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-services/manager-staff-directory-query.service';

/** Autonomous staff-directory sub-module with zero .forRoot() calls and zero sibling imports. */
@Module({
  controllers: [
    ManagerStaffDirectoryQueryController,
    ManagerStaffDirectoryCommandController,
  ],
  providers: [
    ManagerStaffDirectoryReadRepository,
    ManagerStaffDirectoryWriteRepository,
    ManagerStaffDirectoryAuthAccountService,
    ManagerStaffDirectoryQueryService,
    ManagerStaffDirectoryOrchestratorService,
  ],
})
export class StaffDirectoryModule {}
