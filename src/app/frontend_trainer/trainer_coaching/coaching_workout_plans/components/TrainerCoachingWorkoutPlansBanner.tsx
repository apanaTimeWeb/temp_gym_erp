"use client";
// RESPONSIBILITY: Renders the top banner/hero section with module title and CTA for the TrainerWorkoutWorkout Library.
import { Dumbbell } from 'lucide-react';
import { useTranslations } from 'next-intl';

import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/components/TrainerCoachingWorkoutPlansTrainerInfrastructureSkeletonBlock';
import { useTrainerWorkoutFilters } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/useTrainerCoachingWorkoutPlansFilters';
import { useTrainerWorkoutsQuery, useTrainerWorkoutExercisesQuery } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/useTrainerCoachingWorkoutPlansQuery';

/** Renders the workout feature's contextual banner using semantic tokens and accessible status communication. */
export default function TrainerWorkoutBanner() {
  const t = useTranslations('TRAINER_WORKOUT');
  const { sortBy, sortDirection } = useTrainerWorkoutFilters();
  const workoutsQuery = useTrainerWorkoutsQuery('', 'All', 1, sortBy, sortDirection);
  const exercisesQuery = useTrainerWorkoutExercisesQuery('', 'All', 1, sortBy, sortDirection);
  const { data: wData, isPending: isWorkoutsPending, isError: isWorkoutsError, refetch: refetchWorkouts } = workoutsQuery;
  const { data: eData, isPending: isExercisesPending, isError: isExercisesError, refetch: refetchExercises } = exercisesQuery;

  if (isWorkoutsPending || isExercisesPending) {
    return (
      <div className="rounded-xl border border-border bg-card p-5" aria-busy="true" aria-label={t('TEXT_LOADING_WORKOUT_DATABASE')}>
        <TrainerInfrastructureSkeletonBlock className="h-12 rounded-lg" />
      </div>
    );
  }
  if (isWorkoutsError || isExercisesError || !wData || !eData) {
    return (
      <div role="alert" className="rounded-xl border border-danger-bg bg-danger-bg p-5 text-danger">
        <p>{t('TEXT_UNABLE_TO_LOAD_WORKOUT_DATABASE')}</p>
        <button
          type="button"
          onClick={() => { void refetchWorkouts(); void refetchExercises(); }}
          className="mt-2 min-h-11 rounded-lg px-3 font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          {t('TEXT_RETRY')}
        </button>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl p-5 sm:p-6 bg-card border border-primary/35 text-text-primary shadow-card">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-primary via-primary/60 to-transparent" />
      <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-primary/15 blur-3xl" />
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-page-title font-extrabold text-text-primary">{t('TEXT_WORKOUT_PLANS')}</h1>
          <p className="text-sm text-secondary mt-1">{t('TEXT_WP_BANNER_SUBTITLE')}</p>
          <p className="text-secondary mt-1.5 text-xs font-medium">
            {wData.total} {t('TEXT_WORKOUT_PROGRAMS')} {eData.total} {t('TEXT_EXERCISES')}
          </p>
        </div>
        <span className="p-3 rounded-xl border border-primary/35 bg-primary-subtle text-primary shrink-0">
          <Dumbbell size={18} className="motion-safe:transform motion-safe:-rotate-12" strokeWidth={2} aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}
