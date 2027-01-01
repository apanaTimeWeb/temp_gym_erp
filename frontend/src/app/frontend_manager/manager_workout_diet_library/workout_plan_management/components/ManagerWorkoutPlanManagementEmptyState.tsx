// RESPONSIBILITY: Renders ManagerWorkoutPlanManagementEmptyState's feature UI and recovery action when no workout plans match.
'use client';
import { Dumbbell, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useManagerWorkoutPlansLogic } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/hooks/useManagerWorkoutPlansLogic';

/** @description Renders the empty state for Manager workout plans with a filter-reset action when filters are active. */
export default function ManagerWorkoutPlanManagementEmptyState() {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  const tOwn = useTranslations('manager_workout_plan_management');
  const { search, levelFilter, clearFilters } = useManagerWorkoutPlansLogic();
  const hasActiveFilters = Boolean(search) || levelFilter !== 'ALL';

  return (
    <div data-testid="manager_workout-workout-plans-empty-state" className="col-span-full flex flex-col items-center gap-3 py-12 text-center">
      <Dumbbell size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
      <p className="text-sm font-semibold text-text-primary">{t('COPY_NO_WORKOUT_PLANS_FOUND')}</p>
      <p className="text-xs text-text-secondary">{t('COPY_TRY_CLEARING_SEARCH_CREATE_WORKOUT_PLAN')}</p>
      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearFilters}
          data-testid="manager_workout-workout-plans-empty-clear-filters"
          className="min-h-11 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-border bg-card text-sm font-semibold text-text-primary hover:bg-input cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{tOwn('COPY_CLEAR_FILTERS')}</span>
        </button>
      )}
    </div>
  );
}

export const ManagerWorkoutPlansEmptyState = ManagerWorkoutPlanManagementEmptyState;
