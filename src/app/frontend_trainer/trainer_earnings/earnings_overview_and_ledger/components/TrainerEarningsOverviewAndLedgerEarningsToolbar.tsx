"use client";
// RESPONSIBILITY: Search, status/type filter, refresh, CSV export, and print toolbar for Trainer Earnings Ledger.
import { Download, Printer, RefreshCw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface TrainerEarningsToolbarProps {
  draftSearch: string;
  setDraftSearch: (value: string) => void;
  statusFilter: string;
  typeFilter: string;
  updateUrlParam: (key: string, value: string | null) => void;
  onExportCsv?: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function TrainerEarningsOverviewAndLedgerEarningsToolbar({
  draftSearch,
  setDraftSearch,
  statusFilter,
  typeFilter,
  updateUrlParam,
  onExportCsv,
  onRefresh,
  isRefreshing = false,
}: TrainerEarningsToolbarProps) {
  const t = useTranslations('TRAINER_EARNINGS');

  return (
    <div className="p-4 rounded-2xl border border-border bg-card shadow-card flex flex-col xl:flex-row gap-3 items-start xl:items-center justify-between">
      <h2 className="text-section-title font-semibold text-text-primary">{t('TEXT_EARNINGS_LEDGER')}</h2>
      <div className="flex flex-col sm:flex-row gap-2.5 w-full xl:w-auto xl:items-center flex-wrap">
        <div className="relative w-full sm:w-64">
          <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-info-text pointer-events-none" aria-hidden="true" />
          <label htmlFor="trainer-earnings-search" className="sr-only">{t('TEXT_SEARCH_EARNINGS_DESCRIPTIONS')}</label>
          <input
            id="trainer-earnings-search"
            type="search"
            maxLength={120}
            placeholder={t('TEXT_SEARCH_DESCRIPTIONS')}
            value={draftSearch}
            onChange={(event) => setDraftSearch(event.target.value)}
            className="w-full h-11 min-h-11 ps-9 pe-11 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
            data-testid="trainer_earnings-earnings-history_search"
          />
          {draftSearch && (
            <button
              type="button"
              onClick={() => { setDraftSearch(''); updateUrlParam('search', null); }}
              aria-label={t('TEXT_CLEAR_SEARCH')}
              className="absolute end-0 top-0 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary rounded-e-xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            id="trainer-earnings-status-filter"
            value={statusFilter}
            onChange={(e) => updateUrlParam('status', e.target.value === 'ALL' ? null : e.target.value)}
            className="h-11 min-h-11 px-3.5 bg-input border border-border-input rounded-xl text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            aria-label={t('TEXT_FILTER_BY_STATUS')}
            data-testid="trainer_earnings-filter-status"
          >
            <option value="ALL">{t('TEXT_ALL_STATUSES')}</option>
            <option value="settled">{t('TEXT_FILTER_STATUS_SETTLED')}</option>
            <option value="pending">{t('TEXT_STATUS_PENDING')}</option>
            <option value="processing">{t('TEXT_STATUS_PROCESSING')}</option>
          </select>

          <select
            id="trainer-earnings-type-filter"
            value={typeFilter}
            onChange={(e) => updateUrlParam('type', e.target.value === 'ALL' ? null : e.target.value)}
            className="h-11 min-h-11 px-3.5 bg-input border border-border-input rounded-xl text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            aria-label={t('TEXT_FILTER_BY_TYPE')}
            data-testid="trainer_earnings-filter-type"
          >
            <option value="ALL">{t('TEXT_ALL_TYPES')}</option>
            <option value="Commission">{t('TEXT_FILTER_TYPE_COMMISSION')}</option>
            <option value="Bonus">{t('TEXT_FILTER_TYPE_BONUS')}</option>
            <option value="Session">{t('TEXT_FILTER_TYPE_SESSION')}</option>
          </select>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label={t('TEXT_REFRESH_EARNINGS_LEDGER')}
              title={t('TEXT_REFRESH_EARNINGS_LEDGER')}
              data-testid="trainer_earnings-refresh-button"
              className="h-11 min-h-11 min-w-11 inline-flex items-center justify-center px-3.5 border border-border bg-info-bg hover:bg-surface-hover text-info-text rounded-xl text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <RefreshCw size={18} strokeWidth={2} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onExportCsv}
            className="h-11 min-h-11 inline-flex items-center gap-1.5 px-4 border border-border bg-info-bg hover:bg-surface-hover text-info-text rounded-xl text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
            data-testid="trainer_earnings-export-csv-button"
          >
            <Download size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('TEXT_EXPORT_CSV')}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-11 min-h-11 inline-flex items-center gap-1.5 px-4 border border-border bg-success-bg hover:bg-surface-hover text-success-text rounded-xl text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
            data-testid="trainer_earnings-export-pdf-button"
          >
            <Printer size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('TEXT_PRINT')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
