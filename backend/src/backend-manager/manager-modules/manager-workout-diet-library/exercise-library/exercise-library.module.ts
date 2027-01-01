// RESPONSIBILITY: Autonomous Tier 4 feature module wiring exercise-library controllers, services & repos (Rules 0E, 0H, 0I).
import { Module } from '@nestjs/common';

import { ManagerExerciseLibraryCommandController } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-controllers/manager-exercise-library-command.controller';
import { ManagerExerciseLibraryQueryController } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-controllers/manager-exercise-library-query.controller';
import { ManagerExerciseLibraryReadRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/manager-exercise-library-read.repository';
import { ManagerExerciseLibraryWriteRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/manager-exercise-library-write.repository';
import { ManagerExerciseLibraryOrchestratorService } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-services/manager-exercise-library-orchestrator.service';
import { ManagerExerciseLibraryQueryService } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-services/manager-exercise-library-query.service';

@Module({
  controllers: [ManagerExerciseLibraryQueryController, ManagerExerciseLibraryCommandController],
  providers: [
    ManagerExerciseLibraryReadRepository,
    ManagerExerciseLibraryWriteRepository,
    ManagerExerciseLibraryQueryService,
    ManagerExerciseLibraryOrchestratorService,
  ],
})
export class ExerciseLibraryModule {}
