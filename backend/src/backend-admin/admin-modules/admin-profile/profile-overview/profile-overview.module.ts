// RESPONSIBILITY: Feature NestJS module for admin-profile/profile-overview (6/7 core infra slots; zero exports).
// FLOW: AdminProfileModule imports ProfileOverviewModule.

import { Module } from '@nestjs/common';

import { AdminProfileOverviewCommandController } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-controllers/admin-profile-overview-command.controller';
import { AdminProfileOverviewQueryController } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-controllers/admin-profile-overview-query.controller';
import { AdminProfileOverviewReadRepository } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-repositories/admin-profile-overview-read.repository';
import { AdminProfileOverviewWriteRepository } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-repositories/admin-profile-overview-write.repository';
import { AdminProfileOverviewCryptoService } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-services/admin-profile-overview-crypto.service';
import { AdminProfileOverviewOrchestratorService } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-services/admin-profile-overview-orchestrator.service';
import { AdminProfileOverviewQueryService } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-services/admin-profile-overview-query.service';

/** Autonomous admin profile overview module (zero sibling imports). */
@Module({
  controllers: [AdminProfileOverviewQueryController, AdminProfileOverviewCommandController],
  providers: [
    AdminProfileOverviewReadRepository,
    AdminProfileOverviewWriteRepository,
    AdminProfileOverviewCryptoService,
    AdminProfileOverviewQueryService,
    AdminProfileOverviewOrchestratorService,
  ],
})
export class ProfileOverviewModule {}
