// RESPONSIBILITY: Renders ManagerWorkoutPlanManagementToolbar's feature UI and orchestrates search/filter controls through module-owned hooks.
'use client';
import { useEffect, useState } from 'react';

import { Plus, RotateCcw, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useManagerInfrastructureDebounce } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDebounce';

import { WORKOUT_LEVEL_FILTER_OPTIONS } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/constants/manager_workout_plans_shared.constants';
import { useManagerWorkoutPlansLogic } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/hooks/useManagerWorkoutPlansLogic';

/** @description Renders search, level filter, filter reset, and Add Plan actions for workout plan management. */
export default function ManagerWorkoutPlanManagementToolbar() {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  const tOwn = useTranslations('manager_workout_plan_management');

  const { search, setSearch, levelFilter, setLevelFilter, clearFilters, openAddWk } =
    useManagerWorkoutPlansLogic();
  const [localSearch, setLocalSearch] = useState(search);
  const [prevSearch, setPrevSearch] = useState(search);

  if (search !== prevSearch) {
    setPrevSearch(search);
    setLocalSearch(search);
  }

  const debouncedSearch = useManagerInfrastructureDebounce(localSearch, 300);

  // Guard against stale debounced commits overwriting an external URL reset (e.g. EmptyState Clear Filters).
  useEffect(() => {
    if (debouncedSearch === localSearch && debouncedSearch !== search) {
      setSearch(debouncedSearch);
    }
  }, [debouncedSearch, localSearch, search, setSearch]);

  const hasActiveFilters = Boolean(search || localSearch || levelFilter !== 'ALL');

  const handleClearFilters = () => {
    setPrevSearch('');
    setLocalSearch('');
    clearFilters();
  };

  return (
    <div className="rounded-xl border border-border bg-card p-3 sm:p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between shadow-card">
      <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 min-w-0 sm:max-w-xs">
          <Search
            size={18}
            strokeWidth={2}
            aria-hidden="true"
            className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary"
          />
          <input
            className="min-h-11 w-full ps-9 pe-3 py-2 text-sm border border-border-input rounded-lg bg-input text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            data-testid="manager_workout-manager-workout-toolbar-input-value"
            type="search"
            maxLength={100}
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder={t('COPY_SEARCH')}
            aria-label={t('COPY_SEARCH')}
          />
        </div>
        <select
          className="min-h-11 w-full sm:w-44 px-3 py-2 border border-border-input rounded-lg text-sm bg-input text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          data-testid="manager_workout-manager-workout-toolbar-select-option"
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          aria-label={t('TEXT_FILTER_WORKOUT_LEVEL')}
        >
          {WORKOUT_LEVEL_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value} data-testid="manager_workout-managerworkouttoolbar-interactive">
              {t(option.labelKey)}
            </option>
          ))}
        </select>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleClearFilters}
            data-testid="manager_workout-manager-workout-toolbar-clear-filters"
            className="min-h-11 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-card text-sm font-medium text-text-secondary hover:text-text-primary hover:bg-input cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tOwn('COPY_CLEAR_FILTERS')}</span>
          </button>
        )}
      </div>
      <button
        data-testid="manager_workout-manager-workout-toolbar-tab"
        onClick={openAddWk}
        className="min-h-11 w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-on-primary bg-primary rounded-lg hover:bg-primary-hover cursor-pointer motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none shrink-0"
        type="button"
      >
        <Plus size={18} strokeWidth={2} aria-hidden="true" />
        <span>{t('COPY_ADD')}</span>
      </button>
    </div>
  );
}

export const ManagerWorkoutPlansToolbar = ManagerWorkoutPlanManagementToolbar;
