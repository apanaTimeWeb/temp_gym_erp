// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-team/team-management (Rule 0A.2).
// FLOW: SuperadminTeamModule imports TeamManagementModule.

import { Module } from '@nestjs/common';

import { SuperadminTeamController } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-controllers/superadmin-team.controller';
import { SuperadminTeamReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-repositories/superadmin-team-read.repository';
import { SuperadminTeamWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-repositories/superadmin-team-write.repository';
import { SuperadminTeamOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-services/superadmin-team-orchestrator.service';

/** Autonomous sub-module owning platform RBAC catalog, alert preferences, and /superadmin/team endpoints. */
@Module({
  controllers: [SuperadminTeamController],
  providers: [
    SuperadminTeamReadRepository,
    SuperadminTeamWriteRepository,
    SuperadminTeamOrchestratorService,
  ],
  exports: [SuperadminTeamOrchestratorService],
})
export class TeamManagementModule {}
