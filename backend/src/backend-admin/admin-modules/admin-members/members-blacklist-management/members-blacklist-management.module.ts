// RESPONSIBILITY: Registers controllers, services, and repositories for members-blacklist-management (Rules 0A.2, 0E).
// FLOW: AdminMembersModule imports MembersBlacklistManagementModule -> mounts /api/v1/admin/blacklist*.

import { Module } from '@nestjs/common';

import { AdminMembersBlacklistManagementCommandController } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-controllers/admin-members-blacklist-management-command.controller';
import { AdminMembersBlacklistManagementQueryController } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-controllers/admin-members-blacklist-management-query.controller';
import { AdminMembersBlacklistManagementReadRepository } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/admin-members-blacklist-management-read.repository';
import { AdminMembersBlacklistManagementWriteRepository } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/admin-members-blacklist-management-write.repository';
import { AdminMembersBlacklistManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-services/admin-members-blacklist-management-orchestrator.service';
import { AdminMembersBlacklistManagementQueryService } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-services/admin-members-blacklist-management-query.service';

/** Autonomous sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    AdminMembersBlacklistManagementQueryController,
    AdminMembersBlacklistManagementCommandController,
  ],
  providers: [
    AdminMembersBlacklistManagementReadRepository,
    AdminMembersBlacklistManagementWriteRepository,
    AdminMembersBlacklistManagementQueryService,
    AdminMembersBlacklistManagementOrchestratorService,
  ],
})
export class MembersBlacklistManagementModule {}
