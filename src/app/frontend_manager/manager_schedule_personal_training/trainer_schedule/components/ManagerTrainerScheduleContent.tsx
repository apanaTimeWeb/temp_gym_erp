// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
'use client';

import { AlertCircle, LayoutGrid, Search, Table2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerTrainerScheduleEmptyState from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/components/ManagerTrainerScheduleEmptyState';
import ManagerTrainerScheduleKPIs from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/components/ManagerTrainerScheduleKPIs';
import ManagerToast from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/components/ManagerTrainerScheduleLocalToast';
import { ManagerTrainerScheduleSectionBoundary } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/components/ManagerTrainerScheduleSectionBoundary';
import ManagerTrainerScheduleShiftModal from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/components/ManagerTrainerScheduleShiftModal';
import ManagerTrainerScheduleSkeleton from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/components/ManagerTrainerScheduleSkeleton';
import ManagerTrainerScheduleTrainerCardsView from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/components/ManagerTrainerScheduleTrainerCardsView';
import ManagerTrainerScheduleWeeklyGrid from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/components/ManagerTrainerScheduleWeeklyGrid';
import { MANAGER_TRAINER_SCHEDULE_STATUS_VALUES } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/constants/manager_trainer_schedule.constants';
import { SHIFT_DAYS } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/constants/manager_trainer_schedule_shared.constants';
import { MANAGER_TRAINER_SCHEDULE_TRAINER_CARDS_VIEW, MANAGER_TRAINER_SCHEDULE_WEEKLY_GRID_VIEW } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/constants/manager_trainer_schedule_view.constants';
import { useManagerTrainerScheduleLogic } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/hooks/useManagerTrainerScheduleLogic';
import type { ShiftDay } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/types/manager_trainer_schedule.types';

/** @description Renders the ManagerTrainerScheduleContent component for its owning Manager frontend boundary. */
export function ManagerTrainerScheduleContent() {
  const t = useTranslations('MANAGER_TRAINER_SCHEDULE');
  const { trainers, toast, hideToast, selectedDay, setSelectedDay, search, setSearch, clearFilters, status, isFetching, error, loadAll, view, setView } = useManagerTrainerScheduleLogic();
  const hasActiveFilters = Boolean(search.trim() || selectedDay !== 'All');

  if (status === MANAGER_TRAINER_SCHEDULE_STATUS_VALUES.PENDING) {
    return <ManagerTrainerScheduleSkeleton />;
  }

  if (status === MANAGER_TRAINER_SCHEDULE_STATUS_VALUES.ERROR) {
    return (
      <div className="min-h-full pb-10 p-6 mt-10">
        <div role="alert" aria-live="assertive" className="max-w-md w-full bg-card border border-danger rounded-2xl p-8 text-center space-y-4 mx-auto shadow-card">
          <div data-testid="manager_schedule-manager-schedule-content-status" className="w-12 h-12 bg-danger-bg text-danger-text rounded-full flex items-center justify-center mx-auto">
            <AlertCircle size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-text-primary">{t('TEXT_GENERIC_ERROR')}</h3>
            <p className="text-sm text-text-secondary mt-1">{error}</p>
          </div>
          <button
            type="button"
            disabled={isFetching}
            aria-busy={isFetching}
            data-testid="manager_schedule-manager-schedule-content-retry"
            onClick={() => void loadAll()}
            className="min-h-11 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t('COPY_TRY_AGAIN')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full pb-10">
      <div className="p-4 sm:p-6 space-y-5">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
          <h1 className="text-page-title font-extrabold text-text-primary">{t('COPY_TRAINER_SCHEDULE_1')}</h1>
        </div>
        <ManagerTrainerScheduleSectionBoundary
          title={t('TS_BOUNDARY_TITLE')}
          message={t('TS_BOUNDARY_MESSAGE')}
          retryLabel={t('TS_BOUNDARY_RETRY')}
          resetKey={view}
        >
          <div className="space-y-5">
            <ManagerTrainerScheduleKPIs />

            <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between bg-card p-4 rounded-2xl border border-border shadow-card">
          <div className="relative w-full lg:w-72 shrink-0">
            <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" aria-hidden="true" />
            <input
              data-testid="manager_schedule-manager-schedule-content-input-value"
              type="search"
              maxLength={120}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('COPY_SEARCH_TRAINER')}
              className="w-full min-h-11 ps-9 pe-3 py-2 text-sm bg-input border border-border-input rounded-xl text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              aria-label={t('COPY_SEARCH_TRAINER')}
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <div role="group" aria-label={t('COPY_DAY')} className="flex items-center gap-1 bg-input border border-border rounded-xl p-1 max-w-full overflow-x-auto">
              <button
                data-testid="manager_schedule-manager-schedule-content-button-action"
                aria-label={t('COPY_ALL')}
                onClick={() => setSelectedDay('All')}
                aria-pressed={selectedDay === 'All'}
                className={`min-h-11 min-w-11 px-3 py-2 text-xs font-semibold rounded-md cursor-pointer motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none ${selectedDay === 'All' ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-primary-text'}`}
                type="button"
              >
                {t('COPY_ALL')}
              </button>
              {SHIFT_DAYS.map((day) => (
                <button
                  data-testid={`manager_schedule-schedule-managerschedulecontent-button-all-${day}`}
                  aria-label={day}
                  aria-pressed={selectedDay === day}
                  key={day}
                  onClick={() => setSelectedDay(day as ShiftDay)}
                  className={`min-h-11 min-w-11 px-2 py-2 text-xs font-semibold rounded-md cursor-pointer motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none ${selectedDay === day ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-primary-text'}`}
                  type="button"
                >
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>

            <div role="group" aria-label={t('COPY_TRAINER_SCHEDULE_1')} className="flex items-center gap-1 bg-input border border-border rounded-lg p-1">
              <button
                data-testid="manager_schedule-manager-schedule-content-button-close-1"
                onClick={() => setView(MANAGER_TRAINER_SCHEDULE_WEEKLY_GRID_VIEW)}
                aria-label={t('COPY_WEEKLY_GRID_VIEW')}
                aria-pressed={view === MANAGER_TRAINER_SCHEDULE_WEEKLY_GRID_VIEW}
                className={`min-h-11 min-w-11 inline-flex items-center justify-center p-2 rounded-md cursor-pointer motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none ${view === MANAGER_TRAINER_SCHEDULE_WEEKLY_GRID_VIEW ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-primary-text'}`}
                type="button"
              >
                <Table2 size={18} strokeWidth={2} aria-hidden="true" />
              </button>
              <button
                data-testid="manager_schedule-manager-schedule-content-button-close-2"
                onClick={() => setView(MANAGER_TRAINER_SCHEDULE_TRAINER_CARDS_VIEW)}
                aria-label={t('COPY_TRAINER_CARDS_VIEW')}
                aria-pressed={view === MANAGER_TRAINER_SCHEDULE_TRAINER_CARDS_VIEW}
                className={`min-h-11 min-w-11 inline-flex items-center justify-center p-2 rounded-md cursor-pointer motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none ${view === MANAGER_TRAINER_SCHEDULE_TRAINER_CARDS_VIEW ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-primary-text'}`}
                type="button"
              >
                <LayoutGrid size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {view === MANAGER_TRAINER_SCHEDULE_WEEKLY_GRID_VIEW ? (
          <ManagerTrainerScheduleWeeklyGrid />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {trainers.map((trainer) => (
              <ManagerTrainerScheduleTrainerCardsView key={trainer.trainerId} trainer={trainer} />
            ))}
            {trainers.length === 0 && (
              <div className="col-span-full">
                <ManagerTrainerScheduleEmptyState isSearching={hasActiveFilters} onClear={hasActiveFilters ? clearFilters : undefined} />
              </div>
            )}
          </div>
        )}
          </div>
        </ManagerTrainerScheduleSectionBoundary>
      </div>

      <ManagerTrainerScheduleShiftModal />
      {toast && <ManagerToast data-testid="manager_schedule-managerschedulecontent-managertoast-3" message={toast.message} type={toast.type} onClose={hideToast} />}
    </div>
  );
}
