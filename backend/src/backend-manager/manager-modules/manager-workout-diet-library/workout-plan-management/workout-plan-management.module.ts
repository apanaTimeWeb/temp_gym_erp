// RESPONSIBILITY: Autonomous Tier 4 feature module wiring workout-plan-management controllers, services & repos (Rules 0E, 0H, 0I).
import { Module } from '@nestjs/common';

import { ManagerWorkoutPlanManagementCommandController } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-controllers/manager-workout-plan-management-command.controller';
import { ManagerWorkoutPlanManagementQueryController } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-controllers/manager-workout-plan-management-query.controller';
import { ManagerWorkoutPlanManagementReadRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/manager-workout-plan-management-read.repository';
import { ManagerWorkoutPlanManagementWriteRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/manager-workout-plan-management-write.repository';
import { ManagerWorkoutPlanManagementOrchestratorService } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-services/manager-workout-plan-management-orchestrator.service';
import { ManagerWorkoutPlanManagementQueryService } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-services/manager-workout-plan-management-query.service';

@Module({
  controllers: [ManagerWorkoutPlanManagementQueryController, ManagerWorkoutPlanManagementCommandController],
  providers: [
    ManagerWorkoutPlanManagementReadRepository,
    ManagerWorkoutPlanManagementWriteRepository,
    ManagerWorkoutPlanManagementQueryService,
    ManagerWorkoutPlanManagementOrchestratorService,
  ],
})
export class WorkoutPlanManagementModule {}
