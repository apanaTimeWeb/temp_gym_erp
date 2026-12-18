"use client";

import { Download, RefreshCw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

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
  const t = useTranslations('TRAINER_PROGRESS_TRACKING');

  return (
    <div className="p-4 border-b border-border bg-surface-highlight flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0 w-full">
        {/* Quick Search */}
        <div className="relative w-full sm:min-w-48 sm:max-w-xs flex-1">
          <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-info pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('TEXT_IP_SEARCH_PLACEHOLDER')}
            aria-label={t('TEXT_IP_SEARCH_ARIA')}
            className="w-full h-11 min-h-11 ps-9 pe-11 py-2 bg-input border border-border rounded-xl text-sm text-text-primary placeholder:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute end-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded cursor-pointer"
              aria-label={t('TEXT_IP_CLEAR_SEARCH')}
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Date Range Dropdown */}
        <div className="w-full sm:w-auto">
          <label htmlFor="progress-date-range-filter" className="sr-only">{t('TEXT_IP_FILTER_DATE_RANGE')}</label>
          <select
            id="progress-date-range-filter"
            value={dateRangeFilter}
            onChange={(e) => setDateRangeFilter(e.target.value as typeof dateRangeFilter)}
            aria-label={t('TEXT_IP_FILTER_DATE_RANGE')}
            className="w-full sm:w-auto h-11 min-h-11 rounded-xl border border-border bg-input dark:[color-scheme:dark] px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <option value="all">{t('TEXT_IP_DATE_ALL')}</option>
            <option value="30d">{t('TEXT_IP_DATE_30D')}</option>
            <option value="3m">{t('TEXT_IP_DATE_3M')}</option>
            <option value="6m">{t('TEXT_IP_DATE_6M')}</option>
            <option value="this_year">{t('TEXT_IP_DATE_THIS_YEAR')}</option>
          </select>
        </div>

        {/* Metric / Category Dropdown */}
        <div className="w-full sm:w-auto">
          <label htmlFor="progress-metric-filter" className="sr-only">{t('TEXT_IP_FILTER_BMI')}</label>
          <select
            id="progress-metric-filter"
            value={bmiCategoryFilter}
            onChange={(e) => setBmiCategoryFilter(e.target.value as typeof bmiCategoryFilter)}
            aria-label={t('TEXT_IP_FILTER_BMI')}
            className="w-full sm:w-auto h-11 min-h-11 rounded-xl border border-border bg-input dark:[color-scheme:dark] px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <option value="all">{t('TEXT_IP_BMI_ALL')}</option>
            <option value="normal">{t('TEXT_IP_BMI_NORMAL')}</option>
            <option value="overweight">{t('TEXT_IP_BMI_OVERWEIGHT')}</option>
            <option value="underweight">{t('TEXT_IP_BMI_UNDERWEIGHT')}</option>
            <option value="body_fat">{t('TEXT_IP_BMI_BODY_FAT')}</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        <span className="text-xs text-secondary font-medium">
          {t('TEXT_IP_SHOWING_FILTERED_ENTRIES', { filtered: filteredCount, total: totalEntries })}
        </span>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label={t('TEXT_IP_REFRESH')}
            title={t('TEXT_IP_REFRESH')}
            data-testid="trainer_progress-refresh"
            className="h-11 min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-border bg-info-bg px-3.5 text-sm font-semibold text-info-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw size={18} strokeWidth={2} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
          </button>
        )}
        {onExportCsv && (
          <button
            type="button"
            onClick={onExportCsv}
            data-testid="trainer_progress-export-csv"
            className="h-11 min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-border bg-success-bg px-4 text-sm font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <Download size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('TEXT_IP_EXPORT_CSV')}</span>
          </button>
        )}
      </div>
    </div>
  );
}
