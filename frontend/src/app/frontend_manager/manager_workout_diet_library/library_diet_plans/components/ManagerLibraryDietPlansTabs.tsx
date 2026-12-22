// RESPONSIBILITY: Renders ManagerLibraryDietPlansTabs's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { Plus, RefreshCw, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useManagerLibraryDietPlansLogic } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/hooks/useManagerLibraryDietPlansLogic';

const TAB_ORDER = ['diet', 'exercises', 'deletion_requests'] as const;

/** @description Renders Library collection tabs plus search/refresh/create controls; all data actions are delegated to the feature hook. @dependencies Local dependencies are owned by this feature module (1 documented module/import dependencies).. @edge-case Preserves the documented interaction and boundary states. */
export default function ManagerLibraryDietPlansTabs() {
  const t = useTranslations('MANAGER_LIBRARY_DIET_PLANS');

  const { view, setView, loadAll, openAddDiet, openAddExercise, search, setSearch, clearFilters, pendingDeletions, isFetching, saving } = useManagerLibraryDietPlansLogic();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const isDiet = view === 'diet';
  const isExercises = view === 'exercises';
  const isDeletionRequests = view === 'deletion_requests';

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = TAB_ORDER.indexOf(view);
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % TAB_ORDER.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_ORDER.length - 1;
    if (nextIndex < 0) return;
    event.preventDefault();
    const nextView = TAB_ORDER[nextIndex];
    if (!nextView) return;
    setView(nextView);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div className="flex flex-col gap-3 border-b border-border bg-card p-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div
        data-testid="manager_library-managerlibrarytabs-tablist"
        className="flex overflow-x-auto"
        role="tablist"
        aria-label={t('COPY_LIBRARY_COLLECTIONS')}
        onKeyDown={handleTabKeyDown}
      >
        <button
          ref={(el) => { tabRefs.current[0] = el; }}
          className={`min-h-11 whitespace-nowrap border-b-2 px-5 py-3 text-sm font-semibold cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${isDiet ? 'border-primary text-primary-text' : 'border-transparent text-text-secondary hover:text-primary-text'}`}
          data-testid="manager_library-manager-library-tabs-button-action-1"
          type="button"
          role="tab"
          tabIndex={isDiet ? 0 : -1}
          aria-selected={isDiet}
          aria-controls="manager-library-tabpanel"
          onClick={() => setView('diet')}
        >{t('COPY_DIET_PLANS')}</button>
        <button
          ref={(el) => { tabRefs.current[1] = el; }}
          className={`min-h-11 whitespace-nowrap border-b-2 px-5 py-3 text-sm font-semibold cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${isExercises ? 'border-primary text-primary-text' : 'border-transparent text-text-secondary hover:text-primary-text'}`}
          data-testid="manager_library-manager-library-tabs-button-action-2"
          type="button"
          role="tab"
          tabIndex={isExercises ? 0 : -1}
          aria-selected={isExercises}
          aria-controls="manager-library-tabpanel"
          onClick={() => setView('exercises')}
        >{t('COPY_EXERCISES')}</button>
        <button
          ref={(el) => { tabRefs.current[2] = el; }}
          className={`min-h-11 whitespace-nowrap border-b-2 px-5 py-3 text-sm font-semibold cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page flex items-center gap-1.5 ${isDeletionRequests ? 'border-primary text-primary-text' : 'border-transparent text-text-secondary hover:text-primary-text'}`}
          data-testid="manager_library-manager-library-tabs-button-action-3"
          type="button"
          role="tab"
          tabIndex={isDeletionRequests ? 0 : -1}
          aria-selected={isDeletionRequests}
          aria-controls="manager-library-tabpanel"
          onClick={() => setView('deletion_requests')}
        >
          <span>{t('TEXT_PENDING_DELETIONS_TAB')}</span>
          {pendingDeletions.length > 0 && (
            <span className="px-1.5 py-0.5 text-2xs font-bold rounded-full bg-warning-bg text-warning-text border border-warning">
              {pendingDeletions.length}
            </span>
          )}
        </button>
      </div>
      <div className="flex flex-col gap-2 px-2 sm:flex-row sm:flex-wrap sm:items-center sm:px-4">
        {!isDeletionRequests && (
          <div className="relative min-w-0 sm:w-64">
            <Search size={18} strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <label htmlFor="manager-library-search" className="sr-only">{t('TEXT_SEARCH_COLLECTION_LABEL', { value: isDiet ? t('TEXT_DIET_PLANS') : t('TEXT_EXERCISES') })}</label>
            <input
              className="min-h-11 w-full rounded-lg border border-border-input bg-input py-2 ps-9 pe-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              data-testid="manager_library-manager-library-tabs-manager-library-search"
              id="manager-library-search"
              type="search"
              maxLength={120}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('TEXT_SEARCH_COLLECTION', { value: isDiet ? t('TEXT_DIET_PLANS') : t('TEXT_EXERCISES') })}
            />
          </div>
        )}
        {!isDeletionRequests && search.trim() && clearFilters && (
          <button
            type="button"
            onClick={clearFilters}
            data-testid="manager_library-clear-filters"
            className="min-h-11 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t('COPY_CLEAR_FILTERS')}
          </button>
        )}
        <button
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border text-text-secondary disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors hover:bg-surface-hover hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          data-testid="manager_library-manager-library-tabs-button-refresh"
          type="button"
          disabled={Boolean(isFetching)}
          aria-busy={Boolean(isFetching)}
          onClick={() => void loadAll()}
          aria-label={t('COPY_REFRESH_LIBRARY')}
        ><RefreshCw size={18} strokeWidth={2} aria-hidden="true" className={isFetching ? 'motion-safe:animate-spin' : undefined} /></button>
        {!isDeletionRequests && (
          <button
            data-testid="manager_library-manager-library-tabs-is-diet"
            type="button"
            disabled={saving}
            onClick={isDiet ? openAddDiet : openAddExercise}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          ><Plus size={18} strokeWidth={2} aria-hidden="true" />{t('COPY_ADD_2')} {isDiet ? t('TEXT_DIET_PLAN_TITLE') : t('TEXT_EXERCISE')}</button>
        )}
      </div>
    </div>
  );
}
