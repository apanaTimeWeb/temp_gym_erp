"use client";
// RESPONSIBILITY: Exercise-only library overview; does not fetch workout-plan aggregate data.
import { Flame } from 'lucide-react';
import { useTranslations } from 'next-intl';
import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementTrainerInfrastructureSkeletonBlock';
import { useTrainerWorkoutFilters } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/useTrainerCoachingExerciseManagementFilters';
import { useTrainerWorkoutExercisesQuery } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/useTrainerCoachingExerciseManagementQuery';

export default function TrainerWorkoutBanner() {
  const t = useTranslations('TRAINER_WORKOUT');
  const { sortBy, sortDirection } = useTrainerWorkoutFilters();
  const { data, isPending, isError, refetch } = useTrainerWorkoutExercisesQuery('', 'All', 1, sortBy, sortDirection);

  if (isPending) {
    return (
      <div className="min-h-24 rounded-2xl border border-border bg-card p-5" aria-busy="true" aria-label={t('TEXT_LOADING_WORKOUT_DATABASE')}>
        <TrainerInfrastructureSkeletonBlock className="h-12 rounded-lg" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div role="alert" className="min-h-24 rounded-2xl border border-border bg-danger-bg p-5 text-danger-text">
        <p>{t('TEXT_UNABLE_TO_LOAD_WORKOUT_DATABASE')}</p>
        <button type="button" onClick={() => void refetch()} className="mt-2 min-h-11 rounded-lg px-3 font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
          {t('TEXT_RETRY')}
        </button>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden min-h-24 rounded-2xl border border-border bg-card p-5 sm:p-6 text-text-primary shadow-card">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-page-title font-extrabold text-text-primary">{t('TEXT_EXERCISES')}</h1>
          <p className="mt-1 text-sm text-text-secondary">{t('TEXT_EXERCISES_SUBTITLE')}</p>
          <p className="mt-1.5 text-xs text-text-secondary font-medium">{data.total} {t('TEXT_EXERCISES')}</p>
        </div>
        <span className="p-3 rounded-xl border border-border bg-danger-bg text-danger-text shrink-0" aria-hidden="true">
          <Flame size={18} strokeWidth={2} />
        </span>
      </div>
    </div>
  );
}
