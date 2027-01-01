// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-account/account-profile-overview (Rule 0A.2).
// FLOW: SuperadminAccountModule imports AccountProfileOverviewModule (zero unnecessary exports).

import { Module } from '@nestjs/common';

import { SuperadminAccountProfileOverviewCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-controllers/superadmin-account-profile-overview-command.controller';
import { SuperadminAccountProfileOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-controllers/superadmin-account-profile-overview-query.controller';
import { SuperadminAccountProfileOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-repositories/superadmin-account-profile-overview-read.repository';
import { SuperadminAccountProfileOverviewWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-repositories/superadmin-account-profile-overview-write.repository';
import { SuperadminAccountProfileOverviewOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-services/superadmin-account-profile-overview-orchestrator.service';

/** Autonomous sub-module owning /superadmin/profile, /superadmin/export-data, and platform_superadmin_profiles. */
@Module({
  controllers: [
    SuperadminAccountProfileOverviewQueryController,
    SuperadminAccountProfileOverviewCommandController,
  ],
  providers: [
    SuperadminAccountProfileOverviewReadRepository,
    SuperadminAccountProfileOverviewWriteRepository,
    SuperadminAccountProfileOverviewOrchestratorService,
  ],
})
export class AccountProfileOverviewModule {}
