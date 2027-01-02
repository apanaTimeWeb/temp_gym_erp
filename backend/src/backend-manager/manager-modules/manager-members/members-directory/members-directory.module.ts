// RESPONSIBILITY: Registers controllers, services, and concern-split repositories for members-directory (Rules 0A.2, 0E).
// FLOW: ManagerMembersModule imports MembersDirectoryModule -> mounts all 17 /api/v1/manager/members endpoints.

import { Module } from '@nestjs/common';

import { ManagerMembersDirectoryCommandController } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-controllers/manager-members-directory-command.controller';
import { ManagerMembersDirectoryQueryController } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-controllers/manager-members-directory-query.controller';
import { ManagerMembersDirectoryAssignmentsRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-assignments.repository';
import { ManagerMembersDirectoryLookupsRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-lookups.repository';
import { ManagerMembersDirectoryReadRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-read.repository';
import { ManagerMembersDirectoryWriteRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-write.repository';
import { ManagerMembersDirectoryOrchestratorService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory-orchestrator.service';
import { ManagerMembersDirectoryPhotoService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory-photo.service';
import { ManagerMembersDirectoryQueryService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory-query.service';

/** Autonomous members-directory sub-module with zero .forRoot() calls and zero sibling imports. */
@Module({
  controllers: [
    ManagerMembersDirectoryQueryController,
    ManagerMembersDirectoryCommandController,
  ],
  providers: [
    ManagerMembersDirectoryReadRepository,
    ManagerMembersDirectoryLookupsRepository,
    ManagerMembersDirectoryWriteRepository,
    ManagerMembersDirectoryAssignmentsRepository,
    ManagerMembersDirectoryQueryService,
    ManagerMembersDirectoryOrchestratorService,
    ManagerMembersDirectoryPhotoService,
  ],
})
export class MembersDirectoryModule {}
