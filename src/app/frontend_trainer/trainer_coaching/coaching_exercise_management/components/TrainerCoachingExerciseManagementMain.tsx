// RESPONSIBILITY: Composes the Exercise Management screen from feature-owned sections; data access and mutations stay in hooks.
'use client';
import TrainerCoachingExerciseManagementLocalProviders from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementLocalProviders';
import TrainerWorkoutBanner from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementBanner';
import TrainerWorkoutToolbar from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementToolbar';
import TrainerWorkoutExercisesView from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementExercisesView';
import TrainerWorkoutExerciseModal from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementExerciseModal';

export default function TrainerCoachingExerciseManagementMain() {
  return (
    <TrainerCoachingExerciseManagementLocalProviders>
      <section className="min-h-full space-y-5 bg-page p-4 text-text-primary sm:p-6">
        <TrainerWorkoutBanner />
        <div className="space-y-4">
          <TrainerWorkoutToolbar />
          <TrainerWorkoutExercisesView />
        </div>
        <TrainerWorkoutExerciseModal />
      </section>
    </TrainerCoachingExerciseManagementLocalProviders>
  );
}
