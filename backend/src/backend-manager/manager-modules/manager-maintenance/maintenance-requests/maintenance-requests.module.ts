// RESPONSIBILITY: Registers controllers, services, and repositories for maintenance-requests (Rules 0A.2, 0E).
// FLOW: ManagerMaintenanceModule imports MaintenanceRequestsModule -> mounts /api/v1/manager/maintenance*.

import { Module } from '@nestjs/common';

import { ManagerMaintenanceRequestsCommandController } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-controllers/manager-maintenance-requests-command.controller';
import { ManagerMaintenanceRequestsQueryController } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-controllers/manager-maintenance-requests-query.controller';
import { ManagerMaintenanceRequestsReadRepository } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/manager-maintenance-requests-read.repository';
import { ManagerMaintenanceRequestsWriteRepository } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/manager-maintenance-requests-write.repository';
import { ManagerMaintenanceRequestsOrchestratorService } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-services/manager-maintenance-requests-orchestrator.service';
import { ManagerMaintenanceRequestsQueryService } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-services/manager-maintenance-requests-query.service';

/** Autonomous sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    ManagerMaintenanceRequestsQueryController,
    ManagerMaintenanceRequestsCommandController,
  ],
  providers: [
    ManagerMaintenanceRequestsReadRepository,
    ManagerMaintenanceRequestsWriteRepository,
    ManagerMaintenanceRequestsQueryService,
    ManagerMaintenanceRequestsOrchestratorService,
  ],
})
export class MaintenanceRequestsModule {}
