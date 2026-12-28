// RESPONSIBILITY: Tier 3 domain aggregator composing autonomous sub-modules inside manager-schedule-personal-training (Rules 0A, 0E).
// FLOW: BackendManagerModule imports ManagerSchedulePersonalTrainingModule -> mounts completed sub-modules incrementally.

import { Module } from '@nestjs/common';

import { PtAssignmentsModule } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments.module';
import { TrainerScheduleModule } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule.module';

/** Pure domain aggregator with zero business logic and zero exports. */
@Module({
  imports: [PtAssignmentsModule, TrainerScheduleModule],
})
export class ManagerSchedulePersonalTrainingModule {}
