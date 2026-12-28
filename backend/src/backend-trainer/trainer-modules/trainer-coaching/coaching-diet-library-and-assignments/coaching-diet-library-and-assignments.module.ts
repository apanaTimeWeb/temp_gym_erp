// RESPONSIBILITY: Autonomous NestJS feature module for trainer diet library and assignments (Rules 0A.2, 0E, 0I).
// FLOW: TrainerCoachingModule -> CoachingDietLibraryAndAssignmentsModule -> Controllers -> Services -> Repositories.

import { Module } from '@nestjs/common';

import { TrainerDietCommandController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-controllers/trainer-coaching-diet-library-and-assignments-command.controller';
import { TrainerDietQueryController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-controllers/trainer-coaching-diet-library-and-assignments-query.controller';
import { TrainerDietReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-repositories/trainer-coaching-diet-library-and-assignments-read.repository';
import { TrainerDietWriteRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-repositories/trainer-coaching-diet-library-and-assignments-write.repository';
import { TrainerDietOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-services/trainer-coaching-diet-library-and-assignments-orchestrator.service';
import { TrainerDietQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-services/trainer-coaching-diet-library-and-assignments-query.service';

/** Autonomous feature module consuming only host @Global() core slots (4/7 budget). */
@Module({
  controllers: [TrainerDietQueryController, TrainerDietCommandController],
  providers: [
    TrainerDietReadRepository,
    TrainerDietWriteRepository,
    TrainerDietQueryService,
    TrainerDietOrchestratorService,
  ],
})
export class CoachingDietLibraryAndAssignmentsModule {}
