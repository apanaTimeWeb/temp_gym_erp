// RESPONSIBILITY: Autonomous NestJS module for platform-configuration-release-notes (Rules 0A.1, 0I, 75).
// FLOW: SuperadminPlatformConfigurationModule -> imports leaf module (zero exports, forFeature only).

import { Module } from '@nestjs/common';

import { SuperadminReleaseNotesCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-controllers/superadmin-release-notes-command.controller';
import { SuperadminReleaseNotesQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-controllers/superadmin-release-notes-query.controller';
import { SuperadminReleaseNotesReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-repositories/superadmin-release-notes-read.repository';
import { SuperadminReleaseNotesWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-repositories/superadmin-release-notes-write.repository';
import { SuperadminReleaseNotesOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-services/superadmin-release-notes-orchestrator.service';
import { SuperadminReleaseNotesQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-services/superadmin-release-notes-query.service';

/** Autonomous platform release-notes submodule (strictly zero exports). */
@Module({
  controllers: [SuperadminReleaseNotesQueryController, SuperadminReleaseNotesCommandController],
  providers: [
    SuperadminReleaseNotesReadRepository,
    SuperadminReleaseNotesWriteRepository,
    SuperadminReleaseNotesQueryService,
    SuperadminReleaseNotesOrchestratorService,
  ],
})
export class PlatformConfigurationReleaseNotesModule {}
