'use client';
// RESPONSIBILITY: Members-only attendance controls; never exposes trainer self-attendance actions.
import { useEffect, useState } from 'react';
import { Download, Loader2, Plus, RefreshCw, Search, UserCheck, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import TrainerInfrastructureSearchableDropdown from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceTrainerInfrastructureSearchableDropdown';
import { TRAINER_ATTENDANCE_DATE_FILTER_OPTIONS } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceConstants';
import type { TrainerOperationsMemberAttendanceToolbarModel } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/types/TrainerOperationsOperationsMemberAttendanceAuxiliaryTypes';

export default function TrainerOperationsMemberAttendanceMembersToolbar({
  model,
  onExportCsv,
  statusFilter = 'ALL',
  onStatusFilterChange,
  showQuickMark = false,
  onToggleQuickMark,
}: {
  model: TrainerOperationsMemberAttendanceToolbarModel;
  onExportCsv?: () => void;
  statusFilter?: 'ALL' | 'IN_GYM' | 'CHECKED_OUT';
  onStatusFilterChange?: (val: 'ALL' | 'IN_GYM' | 'CHECKED_OUT') => void;
  showQuickMark?: boolean;
  onToggleQuickMark?: () => void;
}) {
  const t = useTranslations('TRAINER_ATTENDANCE');
  const { setSearch: setFilterSearch } = model.filters;
  const [search, setSearch] = useState(model.search);
  const [prevSearch, setPrevSearch] = useState(model.search);
  if (prevSearch !== model.search) {
    setPrevSearch(model.search);
    setSearch(model.search);
  }
  useEffect(() => {
    if (search === model.search) return;
    const timer = setTimeout(() => setFilterSearch(search), 350);
    return () => clearTimeout(timer);
  }, [search, model.search, setFilterSearch]);

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-card flex flex-col xl:flex-row xl:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
        <label htmlFor="trainer-member-attendance-search" className="sr-only">{t('TEXT_SEARCH_PLACEHOLDER')}</label>
        <div className="relative min-w-0 w-full sm:w-64">
          <Search size={18} strokeWidth={2} aria-hidden="true" className="absolute start-3 top-1/2 -translate-y-1/2 text-info-text pointer-events-none" />
          <input id="trainer-member-attendance-search" type="search" maxLength={120} value={search}
            onChange={(event) => setSearch(event.target.value)} placeholder={t('TEXT_SEARCH_PLACEHOLDER')}
            className="h-11 min-h-11 w-full rounded-xl border border-border-input bg-input ps-10 pe-12 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute end-0 top-1/2 -translate-y-1/2 min-w-11 min-h-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              aria-label={t('TEXT_MA_CLEAR_SEARCH')}
            >
              <X size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
        <TrainerInfrastructureSearchableDropdown
          options={TRAINER_ATTENDANCE_DATE_FILTER_OPTIONS.map(option => ({ ...option, label: t(option.labelKey) }))}
          value={model.filterDate} onChange={value => model.filters.setFilterDate(String(value))}
          placeholder={t('TEXT_FILTER_BY_DATE')} ariaLabel={t('TEXT_FILTER_BY_DATE')} className="w-full sm:w-44"
          testId="trainer-member-attendance-filter-date" />
        {onStatusFilterChange && (
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value as 'ALL' | 'IN_GYM' | 'CHECKED_OUT')}
            aria-label={t('TEXT_MA_STATUS_FILTER_LABEL')}
            data-testid="trainer-member-attendance-filter-status"
            className="h-11 min-h-11 w-full sm:w-auto rounded-xl border border-border-input bg-input px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <option value="ALL">{t('TEXT_MA_STATUS_ALL')}</option>
            <option value="IN_GYM">{t('TEXT_MA_STATUS_IN_GYM')}</option>
            <option value="CHECKED_OUT">{t('TEXT_MA_STATUS_CHECKED_OUT')}</option>
          </select>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2.5 justify-end shrink-0">
        {onToggleQuickMark && (
          <button
            type="button"
            onClick={onToggleQuickMark}
            aria-pressed={showQuickMark}
            data-testid="trainer-member-attendance-toggle-quick-mark"
            className={`inline-flex h-11 min-h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
              showQuickMark
                ? 'border-success bg-success text-on-success shadow-sm'
                : 'border-success bg-success-bg hover:opacity-90 text-success-text'
            }`}
          >
            <UserCheck size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('TEXT_MA_QUICK_MARK_SHORT')}</span>
          </button>
        )}
        <button type="button" onClick={() => void model.handleRefresh()} disabled={model.isRefreshing}
          aria-label={t('TEXT_REFRESH_ATTENDANCE_RECORDS')}
          className="inline-flex h-11 min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-info-bg hover:opacity-90 px-4 text-sm text-info-text font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60 cursor-pointer">
          {model.isRefreshing ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" /> : <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />}
          <span>{t('TEXT_REFRESH')}</span>
        </button>
        {onExportCsv && (
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex h-11 min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-info-bg hover:opacity-90 px-4 text-sm text-info-text font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer-member-attendance-export-csv"
          >
            <Download size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('TEXT_MA_EXPORT')}</span>
          </button>
        )}
        <button type="button" onClick={model.openModal} disabled={model.markAttendancePending}
          className="inline-flex h-11 min-h-11 items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-4 text-sm font-semibold text-on-primary shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60 cursor-pointer">
          <Plus size={17} strokeWidth={2.2} aria-hidden="true" />{t('TEXT_ADD_RECORD')}
        </button>
      </div>
    </div>
  );
}


export type { TrainerOperationsMemberAttendanceToolbarModel } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/types/TrainerOperationsOperationsMemberAttendanceAuxiliaryTypes';
