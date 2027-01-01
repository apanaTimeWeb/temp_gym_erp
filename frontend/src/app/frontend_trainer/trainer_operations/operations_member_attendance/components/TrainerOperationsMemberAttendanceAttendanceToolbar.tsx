"use client";
// RESPONSIBILITY: Toolbar for Attendance — tabs, search, date filter, view-mode toggle, and action buttons.
// DATA FLOW: props (from TrainerAttendanceMain) → URL state via useTrainerAttendanceFilters setters
import { useState } from 'react';

import { RefreshCw, Search, Calendar as CalendarIcon, List, Plus, LogIn, LogOut, Loader2, Download, X } from 'lucide-react';

import { useTranslations } from 'next-intl';

import { TRAINER_ATTENDANCE_TABS, TRAINER_ATTENDANCE_DATE_FILTER_OPTIONS } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceConstants';

import TrainerInfrastructureSearchableDropdown from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceTrainerInfrastructureSearchableDropdown';

import type { TrainerAttendanceToolbarProps } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/types/TrainerOperationsMemberAttendanceAttendanceToolbarTypes';








/**
 * @description Toolbar for Attendance — tabs, search, date filter, view-mode toggle, and action buttons.
 * @dependencies props (from TrainerAttendanceMain) → URL state via useTrainerAttendanceFilters setters
 * @edge-case Preserves the owning feature’s loading, empty, error, permission, and recovery behavior instead of inventing fallback business data.
 */
/**
 * @description Renders the attendance feature's filtering and control surface, preserving URL/query state and accessible interaction semantics.
 * @dependencies Uses only documented attendance module dependencies and approved global infrastructure/UI primitives.
 * @edge-case Preserves documented loading, empty, error, accessibility, responsive, and recovery behavior without inventing business fallbacks.
 */
export default function TrainerAttendanceToolbar({
  tab, setTab, viewMode, search, setSearch,
  filterDate, setFilterDate,
  onAddRecord, onRefresh, onExportCsv, onSelfCheckIn, onSelfCheckOut,
  selfCheckInPending, selfCheckOutPending, isRefreshing,
  setViewMode,
}: TrainerAttendanceToolbarProps) {
  const t = useTranslations('TRAINER_ATTENDANCE');
  const [localSearch, setLocalSearch] = useState(search);
  const [prevSearch, setPrevSearch] = useState(search);
  if (prevSearch !== search) {
    setPrevSearch(search);
    setLocalSearch(search);
  }

  return (
    <div className="border-b border-border flex flex-col sm:flex-row justify-between items-start sm:items-center flex-wrap">
      {/* Tabs */}
      <div className="flex flex-wrap">
        {TRAINER_ATTENDANCE_TABS.map((tabOption) => (
          <button type="button"
            key={tabOption}
            onClick={() => setTab(tabOption)}
            aria-pressed={tab === tabOption}
            className={`min-h-11 px-5 py-3.5 text-sm font-medium motion-safe:transition-all border-b-2 cursor-pointer ${tab === tabOption
                ? 'text-primary-text bg-primary-subtle border-primary'
                : 'border-transparent text-text-secondary hover:text-primary-text'
              } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95`} data-testid={`trainer_attendance-attendance-toolbar-tab-${tabOption.toLowerCase()}`}>
            {t(tabOption === 'MEMBERS' ? 'TEXT_MEMBERS_TAB' : 'TEXT_MY_ATTENDANCE_TAB')}
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="w-full sm:w-auto px-4 py-2.5 flex flex-wrap gap-2.5 items-center">
        {/* My Attendance view toggle */}
        {tab === 'MY_ATTENDANCE' && setViewMode && (
          <div className="flex bg-input border border-border rounded-lg p-0.5">
            <button type="button"
              onClick={() => setViewMode('calendar')}
              className={`min-h-11 flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md motion-safe:transition-all cursor-pointer ${viewMode === 'calendar' ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-primary-text'
                } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95`} data-testid="trainer_attendance-trainerattendancetoolbar-button_2">
              <CalendarIcon size={18} strokeWidth={2} aria-hidden="true" /> {t("TEXT_CALENDAR")}</button>
            <button type="button"
              onClick={() => setViewMode('table')}
              className={`min-h-11 flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md motion-safe:transition-all cursor-pointer ${viewMode === 'table' ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-primary-text'
                } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95`} data-testid="trainer_attendance-trainerattendancetoolbar-button_3">
              <List size={18} strokeWidth={2} aria-hidden="true" /> {t("TEXT_LIST")}</button>
          </div>
        )}

        {/* Search */}
        <div className="relative w-full sm:min-w-48 sm:w-64">
          <Search size={18} className="absolute start-3 top-1/2 -translate-y-1/2 text-info-text pointer-events-none" strokeWidth={2} aria-hidden="true" />
          <label htmlFor="trainer-attendance-search" className="sr-only">{t('TEXT_SEARCH_PLACEHOLDER')}</label>
          <input
            id="trainer-attendance-search"
            maxLength={120}
            value={localSearch}
            onChange={e => { const value = e.target.value; setLocalSearch(value); setSearch(value); }}
            placeholder={t('TEXT_SEARCH_PLACEHOLDER')}
            className="min-h-11 ps-9 pe-12 py-2 border border-border-input bg-input text-text-primary placeholder:text-text-secondary rounded-lg text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring w-full motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out" data-testid="trainer_attendance-trainerattendancetoolbar-input_4" />
          {localSearch && (
            <button
              type="button"
              onClick={() => { setLocalSearch(''); setSearch(''); }}
              className="absolute end-0 top-1/2 -translate-y-1/2 min-w-11 min-h-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              aria-label={t('TEXT_MA_CLEAR_SEARCH')}
            >
              <X size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Date filter */}
        <TrainerInfrastructureSearchableDropdown
          options={TRAINER_ATTENDANCE_DATE_FILTER_OPTIONS.map((option) => ({ ...option, label: t(option.labelKey) }))}
          value={filterDate}
          onChange={(val: string | number) => setFilterDate(String(val))}
          placeholder={t("TEXT_FILTER_BY_DATE")}
          ariaLabel={t("TEXT_FILTER_BY_DATE")}
          className="w-full sm:w-36"
          testId="trainer-attendance-attendance-toolbar-filter" />

        {/* Refresh */}
        <button type="button"
          onClick={onRefresh}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 min-h-11 flex items-center justify-center gap-2 px-3 py-2 text-sm border border-border bg-info-bg hover:opacity-90 rounded-xl text-info-text motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95 cursor-pointer"
          aria-label={t("TEXT_REFRESH_ATTENDANCE_RECORDS")} data-testid="trainer_attendance-attendance-toolbar_refresh">
          {isRefreshing ? <Loader2 size={18} className="motion-safe:animate-spin motion-reduce:hidden" strokeWidth={2} aria-hidden="true" /> : <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />}
        </button>

        {/* Export Log */}
        {onExportCsv && (
          <button
            type="button"
            onClick={onExportCsv}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm border border-border bg-info-bg hover:opacity-90 rounded-xl text-info-text font-semibold motion-safe:transition-colors cursor-pointer"
            data-testid="trainer_attendance-toolbar-export-csv"
          >
            <Download size={18} strokeWidth={2} aria-hidden="true" />
            {t('TEXT_MA_EXPORT')}
          </button>
        )}

        {/* Self Check-in / Check-out (My Attendance tab only) */}
        {tab === 'MY_ATTENDANCE' && (
          <>
            <button type="button"
              onClick={onSelfCheckIn}
              disabled={selfCheckInPending}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-28 min-h-11 flex items-center justify-center gap-2 px-3 py-2 text-sm bg-success hover:opacity-90 text-on-success font-semibold rounded-xl disabled:opacity-70 shadow-sm motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95 cursor-pointer" data-testid="trainer_attendance-trainerattendancetoolbar-button_7">
              {selfCheckInPending ? <Loader2 size={18} className="motion-safe:animate-spin motion-reduce:hidden" strokeWidth={2} aria-hidden="true" /> : <LogIn size={18} strokeWidth={2} aria-hidden="true" />}
              {t("TEXT_CHECK_IN")}</button>
            <button type="button"
              onClick={onSelfCheckOut}
              disabled={selfCheckOutPending}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-28 min-h-11 flex items-center justify-center gap-2 px-3 py-2 text-sm border border-warning bg-warning-bg hover:opacity-90 text-warning-text font-semibold rounded-xl disabled:opacity-70 motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95 cursor-pointer" data-testid="trainer_attendance-trainerattendancetoolbar-button_8">
              {selfCheckOutPending ? <Loader2 size={18} className="motion-safe:animate-spin motion-reduce:hidden" strokeWidth={2} aria-hidden="true" /> : <LogOut size={18} strokeWidth={2} aria-hidden="true" />}
              {t("TEXT_CHECK_OUT")}</button>
          </>
        )}

        {/* Add Record */}
        {tab === 'MEMBERS' && (
          <button type="button"
            onClick={onAddRecord}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-28 min-h-11 flex items-center justify-center gap-2 px-3.5 py-2 text-sm bg-primary text-on-primary font-semibold rounded-xl hover:bg-primary-hover shadow-sm motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95 cursor-pointer" data-testid="trainer_attendance-attendance-toolbar_add">
            <Plus size={18} strokeWidth={2} aria-hidden="true" /> {t("TEXT_ADD_RECORD")}</button>
        )}
      </div>
    </div>
  );
}

