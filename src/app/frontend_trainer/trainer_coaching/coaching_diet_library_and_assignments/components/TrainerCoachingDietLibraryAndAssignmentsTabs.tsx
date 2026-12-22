"use client";
// RESPONSIBILITY: Renders Diet Library search, goal filtering, sorting, and refresh/create controls; does not own server data.
import { ArrowDown, ArrowUp, Plus, RefreshCw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { TRAINER_LIBRARY_GOALS } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/config/TrainerCoachingDietLibraryAndAssignmentsConstants';
import type { TrainerLibraryTabsProps } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsTabsProps';
import type {
  TrainerLibraryFilterGoal,
  TrainerLibrarySortField,
} from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsTypes';

export default function TrainerLibraryTabs({
  search,
  setSearch,
  filterGoal,
  setFilterGoal,
  sortBy = 'name',
  sortDirection = 'asc',
  onSortChange,
  onRefresh,
  onCreate,
}: TrainerLibraryTabsProps) {
  const t = useTranslations('TRAINER_LIBRARY');

  return (
    <div className="rounded-2xl border border-border flex flex-wrap gap-3 justify-between items-center bg-card p-4 shadow-card">
      <div className="flex flex-wrap gap-2.5 items-center flex-1 min-w-0 w-full lg:w-auto">
        <div className="relative w-full sm:min-w-52 sm:max-w-xs flex-1">
          <Search size={18} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-info-text pointer-events-none" strokeWidth={2} aria-hidden="true" />
          <input
            maxLength={120}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('TEXT_SEARCH_DIET_PLANS')}
            aria-label={t('TEXT_SEARCH_DIET_PLANS_793027')}
            className="h-11 min-h-11 ps-10 pe-11 py-2 border border-border-input rounded-xl text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring w-full bg-input text-text-primary placeholder:text-text-secondary motion-safe:transition-colors"
            data-testid="trainer_library-library-tabs_search"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label={t('TEXT_CLEAR_DIET_SEARCH')}
              className="absolute end-0 top-0 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text rounded-e-xl cursor-pointer"
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        <select
          value={filterGoal}
          onChange={(event) => setFilterGoal(event.target.value as TrainerLibraryFilterGoal)}
          aria-label={t('TEXT_FILTER_DIET_PLANS_BY_GOAL')}
          className="h-11 min-h-11 w-full sm:w-auto px-3.5 border border-border-input rounded-xl text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring bg-input text-text-primary motion-safe:transition-colors cursor-pointer"
          data-testid="trainer_library-library-tabs_filter"
        >
          <option value="All" data-testid="trainer_library-library-tabs_goal_option_all">{t('TEXT_ALL_GOALS')}</option>
          {TRAINER_LIBRARY_GOALS.map((goal) => (
            <option key={goal.value} value={goal.value} data-testid={`trainer_library-library-tabs_goal_option${goal.value}`}>
              {t(goal.labelKey)}
            </option>
          ))}
        </select>

        {onSortChange && (
          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <select
              value={sortBy}
              onChange={(event) => onSortChange(event.target.value as TrainerLibrarySortField)}
              aria-label={t('TEXT_SORT_DIET_PLANS')}
              className="h-11 min-h-11 flex-1 sm:flex-initial px-3.5 border border-border-input rounded-xl text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring bg-input text-text-primary cursor-pointer"
              data-testid="trainer_library-library-tabs_sort"
            >
              <option value="name">{t('TEXT_SORT_BY_NAME')}</option>
              <option value="calories">{t('TEXT_SORT_BY_CALORIES')}</option>
              <option value="protein">{t('TEXT_SORT_BY_PROTEIN')}</option>
            </select>
            <button
              type="button"
              onClick={() => onSortChange(sortBy)}
              aria-label={sortDirection === 'asc' ? t('TEXT_SORT_ASCENDING') : t('TEXT_SORT_DESCENDING')}
              title={sortDirection === 'asc' ? t('TEXT_SORT_ASCENDING') : t('TEXT_SORT_DESCENDING')}
              className="h-11 min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl border border-border bg-input hover:bg-surface-hover text-primary-text cursor-pointer"
            >
              {sortDirection === 'asc' ? <ArrowUp size={18} strokeWidth={2} aria-hidden="true" /> : <ArrowDown size={18} strokeWidth={2} aria-hidden="true" />}
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end shrink-0">
        <button
          type="button"
          onClick={() => void onRefresh()}
          aria-label={t('TEXT_REFRESH_DIET_PLANS')}
          title={t('TEXT_REFRESH_DIET_PLANS')}
          className="h-11 min-w-11 min-h-11 flex items-center justify-center gap-2 px-3.5 text-sm border border-border bg-info-bg hover:bg-surface-hover rounded-xl text-info-text font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          data-testid="trainer_library-trainerlibrarytabs-button_3"
        >
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
        </button>
        {onCreate && (
          <button
            type="button"
            onClick={onCreate}
            className="h-11 min-h-11 flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 text-sm bg-primary text-on-primary rounded-xl font-semibold hover:bg-primary-hover shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer_library-trainerlibrarytabs-button-create"
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('TEXT_CREATE_DIET_PLAN')}</span>
          </button>
        )}
      </div>
    </div>
  );
}
