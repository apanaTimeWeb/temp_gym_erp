// RESPONSIBILITY: Registers query/command controllers, services, and repositories for gyms-branches-directory (Rules 0A.2 & 0E).
// FLOW: AdminGymsModule imports GymsBranchesDirectoryModule -> provides isolated branch directory read & write endpoints.

import { Module } from '@nestjs/common';

import { AdminGymsBranchesDirectoryCommandController } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-controllers/admin-gyms-branches-directory-command.controller';
import { AdminGymsBranchesDirectoryQueryController } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-controllers/admin-gyms-branches-directory-query.controller';
import { AdminGymsBranchesDirectoryBreakdownRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-repositories/admin-gyms-branches-directory-breakdown.repository';
import { AdminGymsBranchesDirectoryReadRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-repositories/admin-gyms-branches-directory-read.repository';
import { AdminGymsBranchesDirectoryWriteRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-repositories/admin-gyms-branches-directory-write.repository';
import { AdminGymsBranchesDirectoryEquipmentService } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-services/admin-gyms-branches-directory-equipment.service';
import { AdminGymsBranchesDirectoryOrchestratorService } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-services/admin-gyms-branches-directory-orchestrator.service';
import { AdminGymsBranchesDirectoryQueryService } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-services/admin-gyms-branches-directory-query.service';

/**
 * Autonomous NestJS sub-module for `admin-gyms/gyms-branches-directory`.
 * Uses zero `.forRoot()` calls (Modular Monolith Rule 0E) and zero sibling module imports (Rule 0A.2).
 */
@Module({
  controllers: [
    AdminGymsBranchesDirectoryQueryController,
    AdminGymsBranchesDirectoryCommandController,
  ],
  providers: [
    AdminGymsBranchesDirectoryReadRepository,
    AdminGymsBranchesDirectoryBreakdownRepository,
    AdminGymsBranchesDirectoryWriteRepository,
    AdminGymsBranchesDirectoryQueryService,
    AdminGymsBranchesDirectoryOrchestratorService,
    AdminGymsBranchesDirectoryEquipmentService,
  ],
})
export class GymsBranchesDirectoryModule {}
