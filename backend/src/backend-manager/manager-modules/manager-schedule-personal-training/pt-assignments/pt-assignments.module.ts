// RESPONSIBILITY: Autonomous Tier 4 feature module wiring pt-assignments controllers, services & repositories (Rules 0E, 0H, 0I).
// FLOW: ManagerSchedulePersonalTrainingModule imports PtAssignmentsModule (zero exports, zero sibling imports).

import { Module } from '@nestjs/common';

import { ManagerPtAssignmentsCommandController } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-controllers/manager-pt-assignments-command.controller';
import { ManagerPtAssignmentsQueryController } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-controllers/manager-pt-assignments-query.controller';
import { ManagerPtAssignmentsAnalyticsRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/manager-pt-assignments-analytics.repository';
import { ManagerPtAssignmentsReadRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/manager-pt-assignments-read.repository';
import { ManagerPtAssignmentsWriteRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/manager-pt-assignments-write.repository';
import { ManagerPtAssignmentsOrchestratorService } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-services/manager-pt-assignments-orchestrator.service';
import { ManagerPtAssignmentsQueryService } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-services/manager-pt-assignments-query.service';

/** Standalone feature module for manager PT packages, assignments, workload & session completion. */
@Module({
  controllers: [ManagerPtAssignmentsQueryController, ManagerPtAssignmentsCommandController],
  providers: [
    ManagerPtAssignmentsAnalyticsRepository,
    ManagerPtAssignmentsReadRepository,
    ManagerPtAssignmentsWriteRepository,
    ManagerPtAssignmentsQueryService,
    ManagerPtAssignmentsOrchestratorService,
  ],
})
export class PtAssignmentsModule {}
