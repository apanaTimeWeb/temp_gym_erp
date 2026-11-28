"use client";

import { Download, RefreshCw, Search, X } from 'lucide-react';

export interface TrainerCoachingIndividualProgressProgressTrackingFilterBarProps {
  dateRangeFilter: 'all' | '30d' | '3m' | '6m' | 'this_year';
  setDateRangeFilter: (val: 'all' | '30d' | '3m' | '6m' | 'this_year') => void;
  bmiCategoryFilter: 'all' | 'normal' | 'overweight' | 'underweight' | 'body_fat';
  setBmiCategoryFilter: (val: 'all' | 'normal' | 'overweight' | 'underweight' | 'body_fat') => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  filteredCount: number;
  totalEntries: number;
  onExportCsv?: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function TrainerCoachingIndividualProgressProgressTrackingFilterBar({
  dateRangeFilter,
  setDateRangeFilter,
  bmiCategoryFilter,
  setBmiCategoryFilter,
  searchQuery,
  setSearchQuery,
  filteredCount,
  totalEntries,
  onExportCsv,
  onRefresh,
  isRefreshing = false,
}: TrainerCoachingIndividualProgressProgressTrackingFilterBarProps) {
  const hasActiveFilters = dateRangeFilter !== 'all' || bmiCategoryFilter !== 'all' || searchQuery.trim() !== '';

  return (
    <div className="p-4 border-b border-border bg-surface-highlight flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0 w-full">
        {/* Quick Search */}
        <div className="relative w-full sm:min-w-[200px] sm:max-w-xs flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-sky-500 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes or date..."
            aria-label="Search progress notes"
            className="w-full h-11 min-h-11 pl-9 pr-8 py-2 bg-input border border-border rounded-xl text-sm text-text-primary placeholder:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-secondary hover:text-primary p-1 rounded cursor-pointer"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Date Range Dropdown */}
        <div className="w-full sm:w-auto">
          <label htmlFor="progress-date-range-filter" className="sr-only">Date Range</label>
          <select
            id="progress-date-range-filter"
            value={dateRangeFilter}
            onChange={(e) => setDateRangeFilter(e.target.value as typeof dateRangeFilter)}
            aria-label="Filter by date range"
            className="w-full sm:w-auto h-11 min-h-11 rounded-xl border border-border bg-white dark:bg-[#0F172A] dark:[color-scheme:dark] px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <option value="all">All Dates</option>
            <option value="30d">Last 30 Days</option>
            <option value="3m">Last 3 Months</option>
            <option value="6m">Last 6 Months</option>
            <option value="this_year">This Year</option>
          </select>
        </div>

        {/* Metric / Category Dropdown */}
        <div className="w-full sm:w-auto">
          <label htmlFor="progress-metric-filter" className="sr-only">Filter by Metric</label>
          <select
            id="progress-metric-filter"
            value={bmiCategoryFilter}
            onChange={(e) => setBmiCategoryFilter(e.target.value as typeof bmiCategoryFilter)}
            aria-label="Filter by BMI or metric"
            className="w-full sm:w-auto h-11 min-h-11 rounded-xl border border-border bg-white dark:bg-[#0F172A] dark:[color-scheme:dark] px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <option value="all">All BMI & Metrics</option>
            <option value="normal">Normal BMI (18.5 - 24.9)</option>
            <option value="overweight">Overweight (&gt; 25.0)</option>
            <option value="underweight">Underweight (&lt; 18.5)</option>
            <option value="body_fat">Has Body Fat % Logged</option>
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setDateRangeFilter('all');
              setBmiCategoryFilter('all');
              setSearchQuery('');
            }}
            className="h-11 min-h-11 inline-flex items-center gap-1.5 px-3.5 text-sm font-semibold text-rose-500 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 motion-safe:transition-colors cursor-pointer"
          >
            <X size={14} />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        <span className="text-xs text-secondary font-medium">
          Showing <span className="font-bold text-text-primary">{filteredCount}</span> of {totalEntries} entries
        </span>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh progress entries"
            title="Refresh progress entries"
            data-testid="trainer_progress-refresh"
            className="h-11 min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-sky-500/35 bg-sky-500/15 px-3.5 text-sm font-semibold text-sky-600 dark:text-sky-300 hover:bg-sky-500/25 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw size={16} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
          </button>
        )}
        {onExportCsv && (
          <button
            type="button"
            onClick={onExportCsv}
            data-testid="trainer_progress-export-csv"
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

export const TrainerProgressTrackingFilterBar = TrainerCoachingIndividualProgressProgressTrackingFilterBar;
export type FilterBarProps = TrainerCoachingIndividualProgressProgressTrackingFilterBarProps;
