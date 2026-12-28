// RESPONSIBILITY: Autonomous NestJS feature module for trainer coaching workout plans (Rules 0A.2, 0E, 0I).
// FLOW: TrainerCoachingModule -> CoachingWorkoutPlansModule -> Controllers -> Services -> Repositories.

import { Module } from '@nestjs/common';

import { TrainerWorkoutPlanCommandController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-controllers/trainer-coaching-workout-plans-command.controller';
import { TrainerWorkoutPlanQueryController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-controllers/trainer-coaching-workout-plans-query.controller';
import { TrainerWorkoutPlanReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-repositories/trainer-coaching-workout-plans-read.repository';
import { TrainerWorkoutPlanWriteRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-repositories/trainer-coaching-workout-plans-write.repository';
import { TrainerWorkoutPlanOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-services/trainer-coaching-workout-plans-orchestrator.service';
import { TrainerWorkoutPlanQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-services/trainer-coaching-workout-plans-query.service';

/** Autonomous feature module consuming only host @Global() core slots (4/7 budget). */
@Module({
  controllers: [TrainerWorkoutPlanQueryController, TrainerWorkoutPlanCommandController],
  providers: [
    TrainerWorkoutPlanReadRepository,
    TrainerWorkoutPlanWriteRepository,
    TrainerWorkoutPlanQueryService,
    TrainerWorkoutPlanOrchestratorService,
  ],
})
export class CoachingWorkoutPlansModule {}
