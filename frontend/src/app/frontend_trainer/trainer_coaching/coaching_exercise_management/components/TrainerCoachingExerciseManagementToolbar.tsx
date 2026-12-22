"use client";
// RESPONSIBILITY: Single-workflow coaching_exercise_management search, category/sort filter, refresh, and create action.
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Plus, RefreshCw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import TrainerSearchableDropdown from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementTrainerInfrastructureSearchableDropdown';
import { TRAINER_WORKOUT_CATEGORY_OPTIONS } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/config/TrainerCoachingExerciseManagementConstants';
import { TRAINER_WORKOUT_QUERY_KEYS } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/config/TrainerCoachingExerciseManagementQueryKeys';
import { useTrainerWorkoutFilters } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/useTrainerCoachingExerciseManagementFilters';
import { useTrainerWorkoutStore } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/state/useTrainerCoachingExerciseManagementStore';
import { resolveExerciseQueryScope } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/utils/TrainerCoachingExerciseManagementQueryScope';
import type { TrainerWorkoutSortField } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/types/TrainerCoachingExerciseManagementSortTypes';

export default function TrainerCoachingExerciseManagementToolbar() {
  const t = useTranslations('TRAINER_WORKOUT');
  const queryClient = useQueryClient();
  const scope = resolveExerciseQueryScope();
  const { search, setSearch, category, setCategory, sortBy, sortDirection, setSort } = useTrainerWorkoutFilters({ canonicalizeUrl: true });
  const { setEditExerciseId, setShowExModal } = useTrainerWorkoutStore();
  const [draft, setDraft] = useState(search);
  const [prevSearch, setPrevSearch] = useState(search);
  if (prevSearch !== search) {
    setPrevSearch(search);
    setDraft(search);
  }

  // Effect contract: debounce local search edits before committing to URL query state.
  useEffect(() => {
    if (draft === search) return;
    const timeout = window.setTimeout(() => setSearch(draft), 350);
    return () => window.clearTimeout(timeout);
  }, [draft, search, setSearch]);

  const options = TRAINER_WORKOUT_CATEGORY_OPTIONS.EXERCISE;
  const sortOptions: Array<{ value: TrainerWorkoutSortField; label: string }> = [
    { value: 'name', label: t('TEXT_SORT_EXERCISE_NAME') },
    { value: 'category', label: t('TEXT_SORT_EXERCISE_CATEGORY') },
    { value: 'difficulty', label: t('TEXT_SORT_EXERCISE_DIFFICULTY') },
  ];
  const handleAdd = () => {
    setEditExerciseId(null);
    setShowExModal(true);
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-card flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 flex-wrap flex-1 min-w-0 w-full lg:w-auto">
        <div className="relative w-full sm:min-w-52 sm:max-w-xs flex-1">
          <Search size={18} aria-hidden="true" strokeWidth={2} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-info-text" />
          <label htmlFor="trainer-coaching_exercise_management-search" className="sr-only">{t('TEXT_SEARCH')}</label>
          <input
            id="trainer-coaching_exercise_management-search"
            type="search"
            maxLength={120}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t('TEXT_SEARCH')}
            className="w-full h-11 min-h-11 ps-10 pe-11 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          {draft && (
            <button
              type="button"
              onClick={() => {
                setDraft('');
                setSearch('');
              }}
              aria-label={t('TEXT_CLEAR_EXERCISE_SEARCH')}
              className="absolute end-0 top-0 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text rounded-e-xl cursor-pointer"
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="w-full sm:w-48 shrink-0">
          <TrainerSearchableDropdown
            options={options.map((option) => ({ value: option.value, label: option.labelKey.startsWith('TEXT_') ? t(option.labelKey) : option.labelKey }))}
            value={category}
            onChange={(value: string | number) => setCategory(String(value))}
            ariaLabel={t('TEXT_CATEGORY')}
            placeholder={t('TEXT_ALL_CATEGORIES')}
            className="w-full"
            testId="trainer-coaching_exercise_management-categories"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto shrink-0">
          <div className="flex-1 sm:w-48">
            <TrainerSearchableDropdown
              options={sortOptions}
              value={sortBy}
              onChange={(value: string | number) => setSort(String(value) as TrainerWorkoutSortField)}
              ariaLabel={t('TEXT_SORT_BY')}
              placeholder={t('TEXT_SORT_BY')}
              className="w-full"
              testId="trainer-coaching_exercise_management-sort"
            />
          </div>
          <button
            type="button"
            onClick={() => setSort(sortBy)}
            aria-label={sortDirection === 'asc' ? t('TEXT_SORT_EXERCISE_ASC') : t('TEXT_SORT_EXERCISE_DESC')}
            title={sortDirection === 'asc' ? t('TEXT_SORT_EXERCISE_ASC') : t('TEXT_SORT_EXERCISE_DESC')}
            className="h-11 min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl border border-border bg-input hover:bg-surface-hover text-primary-text cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {sortDirection === 'asc' ? <ArrowUp size={18} strokeWidth={2} aria-hidden="true" /> : <ArrowDown size={18} strokeWidth={2} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end shrink-0">
        <button
          type="button"
          onClick={() => void queryClient.invalidateQueries({ queryKey: TRAINER_WORKOUT_QUERY_KEYS.exercisesAll(scope) })}
          aria-label={t('TEXT_REFRESH')}
          title={t('TEXT_REFRESH')}
          className="h-11 min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl border border-border bg-info-bg hover:bg-surface-hover text-info-text motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleAdd}
          aria-label={`${t('TEXT_ADD')} ${t('TEXT_EXERCISE')}`}
          className="flex-1 sm:flex-initial h-11 min-h-11 inline-flex items-center justify-center gap-2 px-4 bg-primary text-on-primary text-sm font-bold rounded-xl hover:bg-primary-hover shadow-card motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          data-testid="trainer-coaching_exercise_management-add"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('TEXT_ADD')} {t('TEXT_EXERCISE')}</span>
        </button>
      </div>
    </div>
  );
}
