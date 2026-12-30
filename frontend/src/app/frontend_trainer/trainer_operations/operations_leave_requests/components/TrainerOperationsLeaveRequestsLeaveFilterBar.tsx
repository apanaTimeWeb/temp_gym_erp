"use client";
// RESPONSIBILITY: Renders Trainer Leave Requests status pills, leave-type filter, search box, refresh, and CSV export toolbar controls.

import { Download, RefreshCw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { TRAINER_SCHEDULE_LEAVE_TYPE_OPTIONS } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsScheduleConstants';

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
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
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
  onExportCsv,
  onRefresh,
  isRefreshing = false,
}: TrainerOperationsLeaveRequestsLeaveFilterBarProps) {
  const t = useTranslations('TRAINER_SCHEDULE');

  return (
    <div className="p-4 border-b border-border bg-surface-highlight flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`h-11 min-h-11 px-3.5 rounded-xl text-sm font-semibold border motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
            statusFilter === 'ALL'
              ? 'bg-primary text-on-primary border-primary shadow-sm'
              : 'bg-input text-text-secondary border-border hover:text-primary-text'
          }`}
        >
          {t('TEXT_ALL')} ({totalRequests})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('PENDING')}
          className={`h-11 min-h-11 px-3.5 rounded-xl text-sm font-semibold border motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
            statusFilter === 'PENDING'
              ? 'bg-warning-bg text-warning-text border-warning shadow-sm font-bold'
              : 'bg-input text-text-secondary border-border hover:text-warning-text'
          }`}
        >
          {t('TEXT_STATUS_PENDING')} ({pendingCount})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('APPROVED')}
          className={`h-11 min-h-11 px-3.5 rounded-xl text-sm font-semibold border motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
            statusFilter === 'APPROVED'
              ? 'bg-success-bg text-success-text border-success shadow-sm font-bold'
              : 'bg-input text-text-secondary border-border hover:text-success-text'
          }`}
        >
          {t('TEXT_STATUS_APPROVED')} ({approvedCount})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('REJECTED')}
          className={`h-11 min-h-11 px-3.5 rounded-xl text-sm font-semibold border motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
            statusFilter === 'REJECTED'
              ? 'bg-danger-bg text-danger-text border-danger shadow-sm font-bold'
              : 'bg-input text-text-secondary border-border hover:text-danger-text'
          }`}
        >
          {t('TEXT_STATUS_REJECTED')} ({rejectedCount})
        </button>
      </div>

      <div className="flex items-center gap-2.5 flex-wrap w-full xl:w-auto justify-start xl:justify-end">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-11 min-h-11 w-full sm:w-auto rounded-xl border border-border-input bg-input px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          aria-label={t('TEXT_LR_FILTER_BY_LEAVE_TYPE')}
        >
          <option value="ALL">{t('TEXT_LR_ALL_LEAVE_TYPES')}</option>
          {TRAINER_SCHEDULE_LEAVE_TYPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {t(option.labelKey)}
            </option>
          ))}
        </select>

        <div className="relative w-full sm:w-80">
          <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-info-text pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            maxLength={120}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('TEXT_SEARCH_LEAVES')}
            aria-label={t('TEXT_SEARCH_LEAVES')}
            className="h-11 min-h-11 w-full ps-10 pe-12 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="min-w-11 min-h-11 inline-flex items-center justify-center absolute end-0 top-1/2 -translate-y-1/2 text-text-secondary hover:text-primary-text p-1 rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              aria-label={t('TEXT_LR_CLEAR_SEARCH')}
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label={t('TEXT_LR_REFRESH_LEAVES')}
            title={t('TEXT_LR_REFRESH_LEAVES')}
            data-testid="trainer_leave-refresh"
            className="h-11 min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-border bg-info-bg px-3.5 text-sm font-semibold text-info-text hover:opacity-90 disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <RefreshCw size={18} strokeWidth={2} className={isRefreshing ? 'motion-safe:animate-spin motion-reduce:hidden' : ''} aria-hidden="true" />
          </button>
        )}

        {onExportCsv && (
          <button
            type="button"
            onClick={onExportCsv}
            data-testid="trainer_leave-export-csv"
            className="h-11 min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-border bg-success-bg px-4 text-sm font-semibold text-success-text hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Download size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('TEXT_LR_CSV')}</span>
          </button>
        )}
      </div>
    </div>
  );
}

export const TrainerLeaveFilterBar = TrainerOperationsLeaveRequestsLeaveFilterBar;
export type TrainerLeaveFilterBarProps = TrainerOperationsLeaveRequestsLeaveFilterBarProps;
