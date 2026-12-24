// RESPONSIBILITY: Pure domain aggregator composing autonomous admin-members sub-modules (Rule 0A.2).
// FLOW: BackendAdminModule -> AdminMembersModule -> MembersDirectoryModule & MembersBlacklistManagementModule.

import { Module } from '@nestjs/common';

import { MembersBlacklistManagementModule } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/members-blacklist-management.module';
import { MembersDirectoryModule } from '@/backend-admin/admin-modules/admin-members/members-directory/members-directory.module';

/** Pure aggregator module — zero controllers, services, repositories, or DTOs at domain root. */
@Module({
  imports: [MembersDirectoryModule, MembersBlacklistManagementModule],
  exports: [MembersDirectoryModule, MembersBlacklistManagementModule],
})
export class AdminMembersModule {}
