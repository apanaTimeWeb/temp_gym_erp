// RESPONSIBILITY: Tier 3 domain aggregator composing autonomous sub-modules inside manager-workout-diet-library (Rules 0A, 0E).
// NOTE: ExerciseLibraryModule MUST precede WorkoutPlanManagementModule so /manager/workouts/exercises wins over /manager/workouts/:id.
import { Module } from '@nestjs/common';

import { AssignedWorkoutPlansModule } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans.module';
import { ExerciseLibraryModule } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library.module';
import { LibraryDietPlansModule } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans.module';
import { WorkoutPlanManagementModule } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management.module';

@Module({
  imports: [ExerciseLibraryModule, WorkoutPlanManagementModule, LibraryDietPlansModule, AssignedWorkoutPlansModule],
})
export class ManagerWorkoutDietLibraryModule {}
