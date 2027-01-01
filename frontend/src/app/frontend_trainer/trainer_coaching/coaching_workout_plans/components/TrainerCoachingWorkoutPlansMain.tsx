// RESPONSIBILITY: Composes the plans-only screen from feature-owned sections and dialogs; API and mutation logic stay in hooks.
'use client';
import { useTranslations } from 'next-intl';
import TrainerCoachingWorkoutPlansLocalProviders from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/components/TrainerCoachingWorkoutPlansLocalProviders';
import TrainerCoachingWorkoutPlansSectionErrorBoundary from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/components/TrainerCoachingWorkoutPlansSectionErrorBoundary';
import TrainerWorkoutBanner from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/components/TrainerCoachingWorkoutPlansBanner';
import TrainerWorkoutToolbar from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/components/TrainerCoachingWorkoutPlansToolbar';
import TrainerWorkoutPlansView from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/components/TrainerCoachingWorkoutPlansPlansView';
import TrainerWorkoutModal from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/components/TrainerCoachingWorkoutPlansModal';

function TrainerCoachingWorkoutPlansMainContent() {
  const t = useTranslations('TRAINER_WORKOUT');
  const sectionErrorProps = {
    title: t('TEXT_WP_SECTION_ERROR_TITLE'),
    description: t('TEXT_WP_SECTION_ERROR_DESCRIPTION'),
    retryLabel: t('TEXT_RETRY'),
  };

  return (
    <section className="min-h-full space-y-5 bg-page p-4 text-text-primary sm:p-6">
      <TrainerCoachingWorkoutPlansSectionErrorBoundary sectionName="banner" title={sectionErrorProps.title} description={sectionErrorProps.description} retryLabel={sectionErrorProps.retryLabel}>
        <TrainerWorkoutBanner />
      </TrainerCoachingWorkoutPlansSectionErrorBoundary>
      <div className="space-y-4">
        <TrainerWorkoutToolbar />
        <TrainerCoachingWorkoutPlansSectionErrorBoundary sectionName="plans" title={sectionErrorProps.title} description={sectionErrorProps.description} retryLabel={sectionErrorProps.retryLabel}>
          <TrainerWorkoutPlansView />
        </TrainerCoachingWorkoutPlansSectionErrorBoundary>
      </div>
      <TrainerWorkoutModal />
    </section>
  );
}

export default function TrainerCoachingWorkoutPlansMain() {
  return (
    <TrainerCoachingWorkoutPlansLocalProviders>
      <TrainerCoachingWorkoutPlansMainContent />
    </TrainerCoachingWorkoutPlansLocalProviders>
  );
}
