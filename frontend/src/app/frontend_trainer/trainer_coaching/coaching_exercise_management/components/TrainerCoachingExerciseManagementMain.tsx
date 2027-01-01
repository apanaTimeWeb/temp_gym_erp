// RESPONSIBILITY: Composes the Exercise Management screen from feature-owned sections; data access and mutations stay in hooks.
'use client';
import { useTranslations } from 'next-intl';
import TrainerCoachingExerciseManagementLocalProviders from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementLocalProviders';
import TrainerCoachingExerciseManagementSectionErrorBoundary from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementSectionErrorBoundary';
import TrainerWorkoutBanner from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementBanner';
import TrainerWorkoutToolbar from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementToolbar';
import TrainerWorkoutExercisesView from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementExercisesView';
import TrainerWorkoutExerciseModal from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementExerciseModal';

export default function TrainerCoachingExerciseManagementMain() {
  const t = useTranslations('TRAINER_WORKOUT');
  const sectionTitle = t('TEXT_SECTION_ERROR_TITLE');
  const sectionDescription = t('TEXT_SECTION_ERROR_DESCRIPTION');
  const retryLabel = t('TEXT_RETRY');

  return (
    <TrainerCoachingExerciseManagementLocalProviders>
      <section className="min-h-full space-y-5 bg-page p-4 text-text-primary sm:p-6">
        <TrainerCoachingExerciseManagementSectionErrorBoundary
          sectionName="banner"
          title={sectionTitle}
          description={sectionDescription}
          retryLabel={retryLabel}
        >
          <TrainerWorkoutBanner />
        </TrainerCoachingExerciseManagementSectionErrorBoundary>
        <div className="space-y-4">
          <TrainerCoachingExerciseManagementSectionErrorBoundary
            sectionName="toolbar"
            title={sectionTitle}
            description={sectionDescription}
            retryLabel={retryLabel}
          >
            <TrainerWorkoutToolbar />
          </TrainerCoachingExerciseManagementSectionErrorBoundary>
          <TrainerCoachingExerciseManagementSectionErrorBoundary
            sectionName="exercise-list"
            title={sectionTitle}
            description={sectionDescription}
            retryLabel={retryLabel}
          >
            <TrainerWorkoutExercisesView />
          </TrainerCoachingExerciseManagementSectionErrorBoundary>
        </div>
        <TrainerWorkoutExerciseModal />
      </section>
    </TrainerCoachingExerciseManagementLocalProviders>
  );
}
