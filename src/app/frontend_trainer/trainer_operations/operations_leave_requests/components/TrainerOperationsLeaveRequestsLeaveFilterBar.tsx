"use client";

import { Download, RefreshCw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface TrainerOperationsLeaveRequestsLeaveFilterBarProps {
  statusFilter: 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED';
  setStatusFilter: (val: 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED') => void;
  typeFilter: string;
  setTypeFilter: (val: string) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  totalRequests: number;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onExportCsv?: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function TrainerOperationsLeaveRequestsLeaveFilterBar({
  statusFilter,
  setStatusFilter,
  typeFilter,
  setTypeFilter,
  searchQuery,
  setSearchQuery,
  totalRequests,
  approvedCount,
  pendingCount,
  rejectedCount,
  hasActiveFilters,
  onClearFilters,
  onExportCsv,
  onRefresh,
  isRefreshing = false,
}: TrainerOperationsLeaveRequestsLeaveFilterBarProps) {
  const t = useTranslations('TRAINER_SCHEDULE');

  return (
    <div className="p-4 border-b border-border bg-surface-highlight flex flex-wrap items-center justify-between gap-3">
      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`h-11 min-h-11 px-3.5 rounded-xl text-sm font-semibold border motion-safe:transition-all cursor-pointer ${
            statusFilter === 'ALL'
              ? 'bg-primary text-on-primary border-primary shadow-sm'
              : 'bg-input text-secondary border-border hover:text-primary'
          }`}
        >
          {t('TEXT_ALL')} ({totalRequests})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('PENDING')}
          className={`h-11 min-h-11 px-3.5 rounded-xl text-sm font-semibold border motion-safe:transition-all cursor-pointer ${
            statusFilter === 'PENDING'
              ? 'bg-warning-bg text-warning border-warning shadow-sm font-bold'
              : 'bg-input text-secondary border-border hover:text-warning'
          }`}
        >
          {t('TEXT_STATUS_PENDING')} ({pendingCount})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('APPROVED')}
          className={`h-11 min-h-11 px-3.5 rounded-xl text-sm font-semibold border motion-safe:transition-all cursor-pointer ${
            statusFilter === 'APPROVED'
              ? 'bg-success-bg text-success border-success shadow-sm font-bold'
              : 'bg-input text-secondary border-border hover:text-success'
          }`}
        >
          {t('TEXT_STATUS_APPROVED')} ({approvedCount})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('REJECTED')}
          className={`h-11 min-h-11 px-3.5 rounded-xl text-sm font-semibold border motion-safe:transition-all cursor-pointer ${
            statusFilter === 'REJECTED'
              ? 'bg-danger-bg text-danger border-danger shadow-sm font-bold'
              : 'bg-input text-secondary border-border hover:text-danger'
          }`}
        >
          {t('TEXT_STATUS_REJECTED')} ({rejectedCount})
        </button>
      </div>

      {/* Leave Type Dropdown, Search & Actions */}
      <div className="flex items-center gap-2.5 flex-wrap w-full xl:w-auto justify-start xl:justify-end">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-11 min-h-11 w-full sm:w-auto rounded-xl border border-border bg-white dark:bg-[#0F172A] dark:[color-scheme:dark] px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          aria-label="Filter by leave type"
        >
          <option value="ALL">All Leave Types</option>
          <option value="Sick Leave">Sick Leave</option>
          <option value="Casual Leave">Casual Leave</option>
          <option value="Emergency">Emergency</option>
          <option value="Personal">Personal</option>
          <option value="Other">Other</option>
        </select>

        <div className="relative w-full sm:w-auto sm:min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-sky-500 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('TEXT_SEARCH_LEAVES')}
            className="h-11 min-h-11 w-full pl-9 pr-8 py-2 bg-input border border-border rounded-xl text-sm text-text-primary placeholder:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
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

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="h-11 min-h-11 inline-flex items-center gap-1.5 text-sm text-rose-500 font-semibold px-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 motion-safe:transition-colors cursor-pointer"
          >
            <X size={14} />
            <span>{t('TEXT_CLEAR_FILTERS')}</span>
          </button>
        )}

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh leave requests"
            title="Refresh leave requests"
            data-testid="trainer_leave-refresh"
            className="h-11 min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-sky-500/35 bg-sky-500/15 px-3.5 text-sm font-semibold text-sky-600 dark:text-sky-300 hover:bg-sky-500/25 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw size={16} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
          </button>
        )}

        {onExportCsv && (
          <button
            type="button"
            onClick={onExportCsv}
            data-testid="trainer_leave-export-csv"
            className="h-11 min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-teal-500/35 bg-teal-500/15 px-4 text-sm font-semibold text-teal-600 dark:text-teal-300 hover:bg-teal-500/25 cursor-pointer"
          >
            <Download size={16} aria-hidden="true" />
            <span>CSV</span>
          </button>
        )}
      </div>
    </div>
  );
}

export const TrainerLeaveFilterBar = TrainerOperationsLeaveRequestsLeaveFilterBar;
export type TrainerLeaveFilterBarProps = TrainerOperationsLeaveRequestsLeaveFilterBarProps;
