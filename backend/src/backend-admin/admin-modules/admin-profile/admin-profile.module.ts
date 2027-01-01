// RESPONSIBILITY: Pure domain aggregator composing autonomous admin-profile sub-modules (Rule 0A.2).
// FLOW: BackendAdminModule -> AdminProfileModule -> ProfileOverviewModule (1/1 complete).

import { Module } from '@nestjs/common';

import { ProfileOverviewModule } from '@/backend-admin/admin-modules/admin-profile/profile-overview/profile-overview.module';

/** Pure aggregator module — zero controllers, services, repositories, or DTOs at domain root. */
@Module({
  imports: [ProfileOverviewModule],
  exports: [ProfileOverviewModule],
})
export class AdminProfileModule {}
