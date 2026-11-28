"use client";

import { ArrowDown, ArrowUp, Calendar as CalendarIcon, Download, Filter, Plus, RefreshCw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import {
  TRAINER_SESSIONS_SESSION_FILTER_OPTIONS,
  TRAINER_SESSIONS_SESSION_STATUS,
  TRAINER_SESSIONS_SESSION_TYPE,
} from '../config/TrainerCoachingSessionsConstants';
import type { TrainerSessionsSessionFilter } from '../types/TrainerCoachingSessionsTypes';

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
  onClearFilters: () => void;
  hasActiveFilters: boolean;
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
  onClearFilters,
  hasActiveFilters,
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
          <div className="relative w-full sm:col-span-2 lg:w-60 min-w-0">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-sky-500 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sessions or clients..."
              aria-label="Search sessions or clients"
              className="w-full h-11 min-h-11 pl-9 pr-8 py-2 bg-input border border-border rounded-xl text-sm text-text-primary placeholder:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-secondary hover:text-primary p-1 cursor-pointer"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Status Dropdown Filter */}
          <div className="w-full sm:w-auto min-w-0">
            <label htmlFor="session-status-filter" className="sr-only">Filter by Status</label>
            <select
              id="session-status-filter"
              value={statusDropdown}
              onChange={(e) => setStatusDropdown(e.target.value)}
              aria-label="Filter by session status"
              className="w-full sm:w-auto h-11 min-h-11 rounded-xl border border-border bg-white dark:bg-[#0F172A] dark:[color-scheme:dark] px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value={TRAINER_SESSIONS_SESSION_STATUS.UPCOMING}>Upcoming</option>
              <option value={TRAINER_SESSIONS_SESSION_STATUS.COMPLETED}>Completed</option>
              <option value={TRAINER_SESSIONS_SESSION_STATUS.NO_SHOW}>No Show</option>
            </select>
          </div>

          {/* Client / Member Dropdown Filter */}
          <div className="w-full sm:w-auto min-w-0">
            <label htmlFor="session-client-filter" className="sr-only">Filter by Client</label>
            <select
              id="session-client-filter"
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              aria-label="Filter by client name"
              className="w-full sm:w-auto sm:max-w-[175px] truncate h-11 min-h-11 rounded-xl border border-border bg-white dark:bg-[#0F172A] dark:[color-scheme:dark] px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <option value="ALL">All Clients</option>
              {memberOptions.map((opt) => (
                <option key={opt.value} value={opt.label}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Date Picker */}
          <div className="w-full sm:w-auto h-11 min-h-11 flex items-center gap-1.5 bg-input border border-border rounded-xl px-3">
            <CalendarIcon size={15} className="text-amber-500 pointer-events-none shrink-0" aria-hidden="true" />
            <label htmlFor="trainer-sessions-date-input" className="sr-only">{t('TEXT_SESSION_DATE')}</label>
            <input
              id="trainer-sessions-date-input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-transparent text-text-primary text-sm dark:[color-scheme:dark] focus-visible:outline-none"
              aria-label="Filter sessions by date"
            />
          </div>

          {/* Sort Controls */}
          {setSortBy && (
            <div className="flex items-center gap-1.5 w-full sm:w-auto">
              <label htmlFor="session-sort-select" className="sr-only">Sort sessions</label>
              <select
                id="session-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as TrainerSessionsSortField)}
                aria-label="Sort sessions by"
                className="flex-1 sm:flex-initial h-11 min-h-11 rounded-xl border border-border bg-white dark:bg-[#0F172A] dark:[color-scheme:dark] px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                <option value="time">Sort: Time</option>
                <option value="title">Sort: Title</option>
                <option value="status">Sort: Status</option>
              </select>
              {onToggleSortDirection && (
                <button
                  type="button"
                  onClick={onToggleSortDirection}
                  aria-label={`Sort direction ${sortDirection === 'asc' ? 'ascending' : 'descending'}`}
                  title={sortDirection === 'asc' ? 'Ascending' : 'Descending'}
                  className="h-11 min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-border bg-input text-secondary hover:text-primary hover:bg-card motion-safe:transition-colors cursor-pointer"
                >
                  {sortDirection === 'asc' ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                </button>
              )}
            </div>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="h-11 min-h-11 inline-flex items-center justify-center gap-1.5 px-3.5 text-sm font-semibold text-rose-500 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 motion-safe:transition-colors cursor-pointer"
            >
              <X size={14} />
              <span>Clear</span>
            </button>
          )}
        </div>

        {/* Action Buttons: Refresh, Export & Schedule */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Refresh sessions"
              className="h-11 min-h-11 min-w-11 inline-flex items-center justify-center px-3.5 border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 rounded-xl text-sm font-semibold text-sky-600 dark:text-sky-300 motion-safe:transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={16} className={isRefreshing ? 'motion-safe:animate-spin' : ''} />
            </button>
          )}
          <button
            type="button"
            onClick={onExportCsv}
            className="h-11 min-h-11 inline-flex items-center gap-1.5 px-4 border border-teal-500/30 bg-teal-500/10 hover:bg-teal-500/20 rounded-xl text-sm font-semibold text-teal-600 dark:text-teal-300 motion-safe:transition-colors cursor-pointer"
            data-testid="trainer_sessions-export-csv"
          >
            <Download size={16} />
            <span>Export</span>
          </button>
          <button
            type="button"
            onClick={onScheduleClick}
            className="h-11 min-h-11 flex items-center gap-1.5 px-4 bg-primary text-on-primary rounded-xl text-sm font-bold hover:bg-primary-hover shadow-sm shadow-orange-500/20 motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer"
            data-testid="trainer_sessions-main-schedule"
          >
            <Plus size={17} strokeWidth={2.5} />
            <span>{t('TEXT_SCHEDULE_PT')}</span>
          </button>
        </div>
      </div>

      {/* Quick Status Filter Tabs row */}
      <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
        <span className="text-xs font-bold uppercase tracking-wider text-purple-400 mr-1 flex items-center gap-1">
          <Filter size={13} /> Filter:
        </span>
        <div className="h-11 min-h-11 flex flex-wrap items-center bg-input rounded-xl p-1 gap-1 border border-border">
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
              className={`h-9 px-3.5 text-sm font-semibold rounded-lg motion-safe:transition-all cursor-pointer ${
                filter === option.value
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-secondary hover:text-primary'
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
