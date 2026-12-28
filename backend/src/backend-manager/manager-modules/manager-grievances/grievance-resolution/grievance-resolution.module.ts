// RESPONSIBILITY: Registers controllers, services, and repositories for grievance-resolution (Rules 0A.2, 0E).
// FLOW: ManagerGrievancesModule imports GrievanceResolutionModule -> mounts /api/v1/manager/grievance*.

import { Module } from '@nestjs/common';

import { ManagerGrievanceResolutionCommandController } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-controllers/manager-grievance-resolution-command.controller';
import { ManagerGrievanceResolutionQueryController } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-controllers/manager-grievance-resolution-query.controller';
import { ManagerGrievanceResolutionReadRepository } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/manager-grievance-resolution-read.repository';
import { ManagerGrievanceResolutionWriteRepository } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/manager-grievance-resolution-write.repository';
import { ManagerGrievanceResolutionOrchestratorService } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-services/manager-grievance-resolution-orchestrator.service';
import { ManagerGrievanceResolutionQueryService } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-services/manager-grievance-resolution-query.service';

/** Autonomous sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    ManagerGrievanceResolutionQueryController,
    ManagerGrievanceResolutionCommandController,
  ],
  providers: [
    ManagerGrievanceResolutionReadRepository,
    ManagerGrievanceResolutionWriteRepository,
    ManagerGrievanceResolutionQueryService,
    ManagerGrievanceResolutionOrchestratorService,
  ],
})
export class GrievanceResolutionModule {}
