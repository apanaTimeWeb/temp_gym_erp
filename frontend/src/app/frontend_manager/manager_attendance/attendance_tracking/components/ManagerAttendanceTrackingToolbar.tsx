// RESPONSIBILITY: Renders the Attendance search, date, status, period, report, export, and add toolbar controls.
'use client';
import { useState } from 'react';

import { RefreshCw, Plus, Search, Download, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';
import { useManagerInfrastructureDebouncedValueCommit } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLocalDebouncedValueCommit';
import { MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking.constants';
import { useManagerAttendanceTrackingLogic } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLogic';
import type { AttendanceTab } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking.types';

const TAB_LABEL_KEYS: Record<AttendanceTab, string> = {
  'Member Attendance': 'COPY_TAB_MEMBER',
  'Trainer Attendance': 'COPY_TAB_TRAINER',
  'Staff Attendance': 'COPY_TAB_STAFF',
  'Daily Attendance Report': 'COPY_TAB_DAILY_REPORT',
};

export default function ManagerAttendanceTrackingToolbar() {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');

  const {
    tab,
    setTab,
    loadAll,
    isFetching,
    setShowModal,
    search,
    setSearch,
    dateFilter,
    setDateFilter,
    range,
    setRange,
    statusFilter,
    setStatusFilter,
    exportAttendance,
  } = useManagerAttendanceTrackingLogic();

  const [prevSearch, setPrevSearch] = useState(search);
  const [localSearch, setLocalSearch] = useState(search);

  if (search !== prevSearch) {
    setPrevSearch(search);
    setLocalSearch(search);
  }

  useManagerInfrastructureDebouncedValueCommit(localSearch, search, setSearch, 300);

  const isDailyReport = tab === 'Daily Attendance Report';
  const localizedTab = t(TAB_LABEL_KEYS[tab]).toLowerCase();

  return (
    <div className="border-b border-border flex flex-col">
      <div className="p-4 flex flex-col xl:flex-row gap-3 items-stretch xl:items-center justify-between w-full">
        <div className="flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-center flex-1 min-w-0">
          <div className="relative w-full sm:w-auto sm:min-w-52">
            <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
            <input
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ps-9 pe-3 py-2 min-h-11 border border-border-input bg-input text-text-primary rounded-lg text-sm w-full"
              data-testid="manager_attendance-attendance-toolbar-input-value"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder={t('TEXT_SEARCH_TAB', { value: localizedTab })}
              aria-label={t('TEXT_SEARCH_TAB', { value: localizedTab })}
            />
          </div>

          <div className="w-full sm:w-auto">
            <input
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page px-3 py-2 min-h-11 border border-border-input bg-input text-text-primary rounded-lg text-sm w-full"
              data-testid="manager_attendance-attendance-toolbar-input-date"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label={t('TEXT_FILTER_ATTENDANCE_DATE')}
            />
          </div>

          <div className="w-full sm:w-auto">
            <ManagerSearchableDropdown
              dataTestId="manager_attendance-managerattendancetoolbar-managersearchabledropdown-1"
              value={statusFilter || MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ALL_FILTER}
              onChange={(v) => setStatusFilter(String(v) === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ALL_FILTER ? '' : String(v))}
              options={[
                { label: t('COPY_ALL_STATUS'), value: MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ALL_FILTER },
                { label: t('COPY_PRESENT_2'), value: MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.PRESENT },
                { label: t('COPY_ABSENT_2'), value: MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ABSENT },
                { label: t('COPY_LATE'), value: 'LATE' },
                { label: t('COPY_LEAVE_1'), value: MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.LEAVE },
              ]}
              placeholder={t('COPY_STATUS_1')}
            />
          </div>

          <div className="w-full sm:w-40">
            <ManagerSearchableDropdown
              dataTestId="manager_attendance-managerattendancetoolbar-range-dropdown"
              value={range}
              onChange={(v) => setRange(String(v))}
              options={[
                { label: t('TEXT_THIS_MONTH'), value: 'this_month' },
                { label: t('TEXT_LAST_MONTH'), value: 'last_month' },
                { label: t('TEXT_LAST_3_MONTHS'), value: 'last_3_months' },
                { label: t('TEXT_THIS_YEAR'), value: 'this_year' },
                { label: t('TEXT_CUSTOM'), value: 'custom' },
              ]}
              placeholder={t('COPY_PERIOD')}
              ariaLabel={t('TEXT_PERIOD_FILTER_LABEL')}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto xl:ms-auto">
          <button
            data-testid="manager_attendance-attendance-toolbar-daily-report"
            type="button"
            onClick={() => setTab(isDailyReport ? 'Member Attendance' : 'Daily Attendance Report')}
            aria-pressed={isDailyReport}
            className={`min-h-11 min-w-11 flex justify-center items-center gap-2 px-3.5 py-2 text-sm border rounded-xl font-semibold motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${isDailyReport ? 'border-border-focus bg-primary-subtle text-primary-text' : 'border-border bg-input text-text-secondary hover:text-text-primary hover:bg-surface-hover'}`}
          >
            {t('COPY_DAILY_ATTENDANCE_REPORT')}
          </button>
          <button
            data-testid="manager_attendance-attendance-toolbar-load-all"
            type="button"
            disabled={isFetching}
            aria-label={t('COPY_REFRESH_ATTENDANCE')}
            onClick={() => { void loadAll(); }}
            className="min-h-11 min-w-11 flex justify-center items-center gap-2 px-3 py-2 text-sm border border-border bg-info-bg hover:bg-surface-hover rounded-xl text-info-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:duration-base ease-in-out motion-safe:active:scale-95 cursor-pointer disabled:opacity-60"
          >
            {isFetching ? (
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
            ) : (
              <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            )}
          </button>
          <button
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 flex justify-center items-center gap-2 px-3.5 py-2 text-sm border border-border bg-success-bg hover:bg-surface-hover rounded-xl text-success-text font-semibold motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 cursor-pointer"
            data-testid="manager_attendance-attendance-toolbar-button-export"
            onClick={exportAttendance}
            type="button"
          >
            <Download size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_EXPORT')}
          </button>
          <button
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 flex justify-center items-center gap-2 px-4 py-2 text-sm font-semibold bg-primary text-on-primary hover:bg-primary-hover shadow-card rounded-xl motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 cursor-pointer"
            data-testid="manager_attendance-attendance-toolbar-button-add"
            onClick={() => setShowModal(true)}
            type="button"
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_MARK_ATTENDANCE')}
          </button>
        </div>
      </div>
    </div>
  );
}
