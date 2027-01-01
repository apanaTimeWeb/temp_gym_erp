// RESPONSIBILITY: Pure Tier-3 aggregator module for trainer-coaching domain (Rule 0A.2 Domain Quarantine).
// FLOW: BackendTrainerModule imports TrainerCoachingModule -> mounts autonomous trainer-coaching sub-modules.

import { Module } from '@nestjs/common';

import { CoachingDietLibraryAndAssignmentsModule } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/coaching-diet-library-and-assignments.module';
import { CoachingExerciseManagementModule } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/coaching-exercise-management.module';
import { CoachingIndividualProgressModule } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/coaching-individual-progress.module';
import { CoachingProgressComparisonModule } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/coaching-progress-comparison.module';
import { CoachingSessionsModule } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/coaching-sessions.module';
import { CoachingWorkoutPlansModule } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/coaching-workout-plans.module';

/** Pure domain aggregator for trainer-coaching (zero controllers/services/repositories in root). */
@Module({
  imports: [
    CoachingExerciseManagementModule,
    CoachingWorkoutPlansModule,
    CoachingDietLibraryAndAssignmentsModule,
    CoachingSessionsModule,
    CoachingIndividualProgressModule,
    CoachingProgressComparisonModule,
  ],
  exports: [
    CoachingExerciseManagementModule,
    CoachingWorkoutPlansModule,
    CoachingDietLibraryAndAssignmentsModule,
    CoachingSessionsModule,
    CoachingIndividualProgressModule,
    CoachingProgressComparisonModule,
  ],
})
export class TrainerCoachingModule {}
