// RESPONSIBILITY: Registers controller, service, and repositories for members-directory (Rules 0A.2, 0E).
// FLOW: AdminMembersModule imports MembersDirectoryModule -> mounts /api/v1/admin/members/*.

import { Module } from '@nestjs/common';

import { AdminMembersDirectoryQueryController } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-controllers/admin-members-directory-query.controller';
import { AdminMembersDirectoryAnalyticsRepository } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-analytics.repository';
import { AdminMembersDirectoryReadRepository } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-read.repository';
import { AdminMembersDirectoryQueryService } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-services/admin-members-directory-query.service';

/** Autonomous read-only sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [AdminMembersDirectoryQueryController],
  providers: [
    AdminMembersDirectoryReadRepository,
    AdminMembersDirectoryAnalyticsRepository,
    AdminMembersDirectoryQueryService,
  ],
})
export class MembersDirectoryModule {}
