// RESPONSIBILITY: Autonomous Tier 4 feature module wiring trainer-schedule controllers, services & repos (Rules 0E, 0H, 0I).
// FLOW: ManagerSchedulePersonalTrainingModule imports TrainerScheduleModule (zero exports, zero sibling imports).

import { Module } from '@nestjs/common';

import { ManagerTrainerScheduleCommandController } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-controllers/manager-trainer-schedule-command.controller';
import { ManagerTrainerScheduleQueryController } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-controllers/manager-trainer-schedule-query.controller';
import { ManagerTrainerScheduleReadRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-repositories/manager-trainer-schedule-read.repository';
import { ManagerTrainerScheduleWriteRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-repositories/manager-trainer-schedule-write.repository';
import { ManagerTrainerScheduleOrchestratorService } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-services/manager-trainer-schedule-orchestrator.service';
import { ManagerTrainerScheduleQueryService } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-services/manager-trainer-schedule-query.service';

/** Standalone feature module for manager trainer shift scheduling. */
@Module({
  controllers: [ManagerTrainerScheduleQueryController, ManagerTrainerScheduleCommandController],
  providers: [
    ManagerTrainerScheduleReadRepository,
    ManagerTrainerScheduleWriteRepository,
    ManagerTrainerScheduleQueryService,
    ManagerTrainerScheduleOrchestratorService,
  ],
})
export class TrainerScheduleModule {}
