// RESPONSIBILITY: Registers controllers, services, and repositories for the autonomous gyms-branches-directory sub-module (Rule 0A.2 & 0E).
// FLOW: AdminGymsModule imports GymsBranchesDirectoryModule -> provides isolated read-only branch directory endpoints.

import { Module } from '@nestjs/common';

import { AdminGymsBranchesDirectoryQueryController } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-controllers/admin-gyms-branches-directory-query.controller';
import { AdminGymsBranchesDirectoryBreakdownRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-repositories/admin-gyms-branches-directory-breakdown.repository';
import { AdminGymsBranchesDirectoryReadRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-repositories/admin-gyms-branches-directory-read.repository';
import { AdminGymsBranchesDirectoryQueryService } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-services/admin-gyms-branches-directory-query.service';

/**
 * Autonomous NestJS sub-module for `admin-gyms/gyms-branches-directory`.
 * Uses zero `.forRoot()` calls (Modular Monolith Rule 0E) and zero sibling module imports (Rule 0A.2).
 */
@Module({
  controllers: [AdminGymsBranchesDirectoryQueryController],
  providers: [
    AdminGymsBranchesDirectoryReadRepository,
    AdminGymsBranchesDirectoryBreakdownRepository,
    AdminGymsBranchesDirectoryQueryService,
  ],
})
export class GymsBranchesDirectoryModule {}
