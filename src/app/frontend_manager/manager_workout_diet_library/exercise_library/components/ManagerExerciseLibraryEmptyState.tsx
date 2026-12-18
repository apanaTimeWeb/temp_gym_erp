// RESPONSIBILITY: Presents the exercise library's zero-result state without owning search or exercise actions.
'use client';
import { Dumbbell } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface ManagerExerciseLibraryEmptyStateProps {
  search: string;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
}

/** @description Accessible empty state for exercise search results with filter reset recovery. */
export default function ManagerExerciseLibraryEmptyState({
  search,
  hasActiveFilters = false,
  onClearFilters,
}: ManagerExerciseLibraryEmptyStateProps) {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  const exerciseT = useTranslations('manager_exercise_library');
  const trimmedSearch = search.trim();
  const message = trimmedSearch
    ? `${t('COPY_NO_EXERCISES_FOUND_MATCHING_QUOT_2')}${search}${t('COPY_QUOT_2')}`
    : exerciseT('TEXT_NO_EXERCISES_FILTERED');

  return (
    <div
      data-testid="manager-exercise-library-empty-state"
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 py-8 text-center text-text-secondary"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-text-secondary">
        <Dumbbell size={18} strokeWidth={2} aria-hidden="true" />
      </div>
      <p className="text-sm">{message}</p>
      {hasActiveFilters && onClearFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          data-testid="manager_exercise-library-empty-clear-filters"
          className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          {exerciseT('COPY_CLEAR_FILTERS')}
        </button>
      )}
    </div>
  );
}
