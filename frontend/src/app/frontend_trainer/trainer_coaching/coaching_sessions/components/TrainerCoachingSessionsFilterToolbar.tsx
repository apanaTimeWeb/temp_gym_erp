"use client";
// RESPONSIBILITY: Renders Trainer Coaching Sessions search, filter, sort, date, export, refresh, and schedule toolbar controls.

import { ArrowDown, ArrowUp, Calendar as CalendarIcon, Download, Filter, Plus, RefreshCw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import {
  TRAINER_SESSIONS_SESSION_FILTER_OPTIONS,
  TRAINER_SESSIONS_SESSION_STATUS,
  TRAINER_SESSIONS_SESSION_TYPE,
} from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/config/TrainerCoachingSessionsConstants';
import type { TrainerSessionsSessionFilter } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/types/TrainerCoachingSessionsTypes';

export type TrainerSessionsSortField = 'time' | 'title' | 'status';
export type TrainerSessionsSortDirection = 'asc' | 'desc';

interface FilterToolbarProps {
  filter: TrainerSessionsSessionFilter;
  setFilter: (val: TrainerSessionsSessionFilter) => void;
  date: string;
  setDate: (val: string) => void;
  statusDropdown: string;
  setStatusDropdown: (val: string) => void;
  sessionType: string;
  setSessionType: (val: string) => void;
  memberFilter: string;
  setMemberFilter: (val: string) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  sortBy?: TrainerSessionsSortField;
  setSortBy?: (val: TrainerSessionsSortField) => void;
  sortDirection?: TrainerSessionsSortDirection;
  onToggleSortDirection?: () => void;
  memberOptions: Array<{ value: string; label: string }>;
  onScheduleClick: () => void;
  onClearFilters?: () => void;
  hasActiveFilters?: boolean;
  onExportCsv?: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function TrainerCoachingSessionsFilterToolbar({
  filter,
  setFilter,
  date,
  setDate,
  statusDropdown,
  setStatusDropdown,
  setSessionType,
  memberFilter,
  setMemberFilter,
  searchQuery,
  setSearchQuery,
  sortBy = 'time',
  setSortBy,
  sortDirection = 'asc',
  onToggleSortDirection,
  memberOptions,
  onScheduleClick,
  onExportCsv,
  onRefresh,
  isRefreshing = false,
}: FilterToolbarProps) {
  const t = useTranslations('TRAINER_SESSIONS');

  return (
    <div className="bg-card rounded-2xl shadow-card border border-border p-4 space-y-3.5 min-w-0 max-w-full">
      {/* Top row: Dropdown filters, Sort, Search & Action Buttons */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 min-w-0">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-center gap-2.5 flex-1 min-w-0">
          {/* Search box */}
          <div className="relative w-full sm:col-span-2 lg:w-80 min-w-0">
            <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-info-text pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              maxLength={120}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('TEXT_CS_SEARCH_PLACEHOLDER')}
              aria-label={t('TEXT_CS_SEARCH_ARIA')}
              className="w-full h-11 min-h-11 ps-10 pe-11 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute end-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded cursor-pointer"
                aria-label={t('TEXT_CS_CLEAR_SEARCH')}
              >
                <X size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Status Dropdown Filter */}
          <div className="w-full sm:w-auto min-w-0">
            <label htmlFor="session-status-filter" className="sr-only">{t('TEXT_CS_FILTER_STATUS')}</label>
            <select
              id="session-status-filter"
              value={statusDropdown}
              onChange={(e) => setStatusDropdown(e.target.value)}
              aria-label={t('TEXT_CS_FILTER_STATUS')}
              className="w-full sm:w-auto h-11 min-h-11 rounded-xl border border-border-input bg-input px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <option value="ALL">{t('TEXT_CS_ALL_STATUSES')}</option>
              <option value={TRAINER_SESSIONS_SESSION_STATUS.UPCOMING}>{t('TEXT_UPCOMING')}</option>
              <option value={TRAINER_SESSIONS_SESSION_STATUS.COMPLETED}>{t('TEXT_COMPLETED')}</option>
              <option value={TRAINER_SESSIONS_SESSION_STATUS.NO_SHOW}>{t('TEXT_NO_SHOW')}</option>
            </select>
          </div>

          {/* Client / Member Dropdown Filter */}
          <div className="w-full sm:w-auto min-w-0">
            <label htmlFor="session-client-filter" className="sr-only">{t('TEXT_CS_FILTER_CLIENT')}</label>
            <select
              id="session-client-filter"
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              aria-label={t('TEXT_CS_FILTER_CLIENT')}
              className="w-full sm:w-auto sm:max-w-44 truncate h-11 min-h-11 rounded-xl border border-border-input bg-input px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <option value="ALL">{t('TEXT_CS_ALL_CLIENTS')}</option>
              {memberOptions.map((opt) => (
                <option key={opt.value} value={opt.label}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Date Picker */}
          <div className="w-full sm:w-auto h-11 min-h-11 flex items-center gap-1.5 bg-input border border-border-input rounded-xl px-3">
            <CalendarIcon size={18} strokeWidth={2} className="text-warning-text pointer-events-none shrink-0" aria-hidden="true" />
            <label htmlFor="trainer-sessions-date-input" className="sr-only">{t('TEXT_SESSION_DATE')}</label>
            <input
              id="trainer-sessions-date-input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-transparent text-text-primary text-sm focus-visible:outline-none"
              aria-label={t('TEXT_CS_FILTER_DATE')}
            />
          </div>

          {/* Sort Controls */}
          {setSortBy && (
            <div className="flex items-center gap-1.5 w-full sm:w-auto">
              <label htmlFor="session-sort-select" className="sr-only">{t('TEXT_CS_SORT_SESSIONS')}</label>
              <select
                id="session-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as TrainerSessionsSortField)}
                aria-label={t('TEXT_CS_SORT_SESSIONS')}
                className="flex-1 sm:flex-initial h-11 min-h-11 rounded-xl border border-border-input bg-input px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                <option value="time">{t('TEXT_CS_SORT_TIME')}</option>
                <option value="title">{t('TEXT_CS_SORT_TITLE')}</option>
                <option value="status">{t('TEXT_CS_SORT_STATUS')}</option>
              </select>
              {onToggleSortDirection && (
                <button
                  type="button"
                  onClick={onToggleSortDirection}
                  aria-label={t('TEXT_CS_SORT_DIR_ARIA', { direction: sortDirection === 'asc' ? t('TEXT_CS_SORT_ASC') : t('TEXT_CS_SORT_DESC') })}
                  title={sortDirection === 'asc' ? t('TEXT_CS_SORT_ASC') : t('TEXT_CS_SORT_DESC')}
                  className="h-11 min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-border bg-input text-text-secondary hover:text-primary-text hover:bg-card motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                >
                  {sortDirection === 'asc' ? <ArrowUp size={18} strokeWidth={2} aria-hidden="true" /> : <ArrowDown size={18} strokeWidth={2} aria-hidden="true" />}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons: Refresh, Export & Schedule */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label={t('TEXT_CS_REFRESH')}
              className="h-11 min-h-11 min-w-11 inline-flex items-center justify-center px-3.5 border border-border bg-info-bg hover:bg-surface-hover rounded-xl text-sm font-semibold text-info-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={18} strokeWidth={2} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onExportCsv}
            className="h-11 min-h-11 inline-flex items-center gap-1.5 px-4 border border-border bg-success-bg hover:bg-surface-hover rounded-xl text-sm font-semibold text-success-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer_sessions-export-csv"
          >
            <Download size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('TEXT_CS_EXPORT')}</span>
          </button>
          <button
            type="button"
            onClick={onScheduleClick}
            className="h-11 min-h-11 flex items-center gap-1.5 px-4 bg-primary text-on-primary rounded-xl text-sm font-bold hover:bg-primary-hover shadow-sm motion-safe:transition-all motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer_sessions-main-schedule"
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('TEXT_SCHEDULE_PT')}</span>
          </button>
        </div>
      </div>

      {/* Quick Status Filter Tabs row */}
      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <span className="text-xs font-bold uppercase tracking-wider text-chart-secondary me-1 flex items-center gap-1">
          <Filter size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_CS_FILTER_LABEL')}
        </span>
        <div className="min-h-11 flex flex-wrap items-center bg-input rounded-xl p-1 gap-1 border border-border">
          {TRAINER_SESSIONS_SESSION_FILTER_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                setFilter(option.value);
                if (option.value === 'PT') setSessionType(TRAINER_SESSIONS_SESSION_TYPE.PT);
                else if (option.value === 'Group') setSessionType(TRAINER_SESSIONS_SESSION_TYPE.GROUP);
                else setSessionType('ALL');
              }}
              aria-pressed={filter === option.value}
              className={`min-h-11 px-3.5 text-sm font-semibold rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                filter === option.value
                  ? 'bg-primary text-on-primary shadow-card'
                  : 'text-text-secondary hover:text-primary-text'
              }`}
              data-testid={`trainer_sessions-sessions-filter-${option.value.toLowerCase()}`}
            >
              {t(option.labelKey)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
