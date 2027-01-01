// RESPONSIBILITY: Tier 3 domain aggregator composing autonomous sub-modules inside manager-members (Rules 0A, 0E).
// FLOW: BackendManagerModule imports ManagerMembersModule -> mounts members-directory.

import { Module } from '@nestjs/common';

import { MembersDirectoryModule } from '@/backend-manager/manager-modules/manager-members/members-directory/members-directory.module';

/** Pure domain aggregator with zero business logic and zero exports. */
@Module({
  imports: [MembersDirectoryModule],
})
export class ManagerMembersModule {}
