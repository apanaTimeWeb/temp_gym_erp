// RESPONSIBILITY: Autonomous NestJS sub-module bundling trainer exercise management components (Rules 0A.2, 0E, 8).
// FLOW: TrainerCoachingModule imports CoachingExerciseManagementModule (zero .forRoot() calls).

import { Module } from '@nestjs/common';

import { TrainerExerciseCommandController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-controllers/trainer-coaching-exercise-management-command.controller';
import { TrainerExerciseQueryController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-controllers/trainer-coaching-exercise-management-query.controller';
import { TrainerExerciseReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-repositories/trainer-coaching-exercise-management-read.repository';
import { TrainerExerciseWriteRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-repositories/trainer-coaching-exercise-management-write.repository';
import { TrainerExerciseOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-services/trainer-coaching-exercise-management-orchestrator.service';
import { TrainerExerciseQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-services/trainer-coaching-exercise-management-query.service';

/** Autonomous Tier-4 NestJS module for trainer_coaching/coaching_exercise_management. */
@Module({
  controllers: [TrainerExerciseQueryController, TrainerExerciseCommandController],
  providers: [
    TrainerExerciseReadRepository,
    TrainerExerciseWriteRepository,
    TrainerExerciseQueryService,
    TrainerExerciseOrchestratorService,
  ],
})
export class CoachingExerciseManagementModule {}
