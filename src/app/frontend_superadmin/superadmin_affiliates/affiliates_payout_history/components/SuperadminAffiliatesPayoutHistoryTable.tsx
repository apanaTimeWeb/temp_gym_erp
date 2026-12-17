// RESPONSIBILITY: Renders URL-filtered, paginated affiliate payout history table with mobile card-stack support.
'use client';

import { useId } from 'react';

import { Loader2, RefreshCcw, Search, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import Pagination from '@/components/ui/Pagination';

import SuperadminAffiliatesPayoutHistoryEmptyState from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/components/SuperadminAffiliatesPayoutHistoryEmptyState';
import SuperadminAffiliatesPayoutHistoryTableRow from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/components/SuperadminAffiliatesPayoutHistoryTableRow';
import {
  SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER,
  SUPERADMIN_AFFILIATE_PAYOUT_PAGE_SIZE_OPTIONS,
  SUPERADMIN_AFFILIATE_PAYOUT_STATUS_CODES,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/constants/superadmin_affiliates_payout_history.constants';

import type {
  AffiliatePayoutRecord,
  AffiliatePayoutStatusFilter,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/types/superadmin_affiliates_payout_history.types';
import type { SuperadminAffiliatesPayoutHistoryProps } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/types/superadmin_affiliates_payout_history_payout_history.types';

const TABLE_COLUMN_COUNT = 6;

const MOBILE_CARD_TABLE_CLASSES = [
  'w-full text-start border-collapse max-md:block max-md:min-w-0',
  'max-md:[&_thead]:sr-only max-md:[&_tbody]:block max-md:[&_tbody]:p-3',
  'max-md:[&_tbody_tr]:mb-3 max-md:[&_tbody_tr]:grid max-md:[&_tbody_tr]:grid-cols-1 max-md:[&_tbody_tr]:w-full',
  'max-md:[&_tbody_tr]:rounded-xl max-md:[&_tbody_tr]:border max-md:[&_tbody_tr]:border-border max-md:[&_tbody_tr]:bg-card',
  'max-md:[&_tbody_td]:grid max-md:[&_tbody_td]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:gap-3',
  'max-md:[&_tbody_td]:w-full max-md:[&_tbody_td]:border-0 max-md:[&_tbody_td]:p-3',
  'max-md:[&_tbody_td::before]:content-[attr(data-mobile-label)] max-md:[&_tbody_td::before]:text-text-secondary',
  'max-md:[&_tbody_td::before]:text-xs max-md:[&_tbody_td::before]:font-semibold max-md:[&_tbody_td::before]:uppercase',
].join(' ');

/**
 * @description Renders searchable, filterable payout ledger table on desktop and semantic cards below 768px.
 * @dependencies Delegates row rendering to SuperadminAffiliatesPayoutHistoryTableRow and empty state to EmptyState.
 * @edge-case Maintains strict colSpan === th count === 6, 44px touch targets, and URL-synced pagination.
 */
export default function SuperadminAffiliatesPayoutHistoryTable({
  payouts,
  isPending,
  isError,
  onRetry,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  currentPage,
  totalPages,
  pageSize,
  totalRecords,
  onPageChange,
  onPageSizeChange,
  onClearFilters,
}: SuperadminAffiliatesPayoutHistoryProps) {
  const t = useTranslations('superadmin_affiliates');
  const locale = useLocale();
  const pageSizeSelectId = useId();
  const searchInputId = useId();
  const statusSelectId = useId();

  const hasActiveFilters = Boolean(searchQuery.trim() || statusFilter !== SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER);
  const startRow = totalRecords === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endRow = Math.min(currentPage * pageSize, totalRecords);
  const formatCount = (value: number) => new Intl.NumberFormat(locale).format(value);

  const thClass = 'px-4 py-4 text-xs font-semibold text-text-secondary uppercase tracking-wider text-start';
  const inputClass =
    'min-h-11 px-3 py-2 bg-input border border-border-input rounded-xl text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base';

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-card flex flex-col min-h-96 min-w-0">
      <div className="border-b border-border p-4 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
        <div className="relative flex-1 min-w-48 sm:max-w-xs">
          <label htmlFor={searchInputId} className="sr-only">
            {t('ui.search_payouts')}
          </label>
          <Search
            size={18}
            strokeWidth={2}
            className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
            aria-hidden="true"
          />
          <input
            id={searchInputId}
            type="text"
            placeholder={t('ui.search_payouts')}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className={`${inputClass} ps-10 pe-11 w-full`}
            data-testid="affiliates_payout_history-search-input"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label={t('ui.clear_search')}
              className="min-w-11 min-h-11 inline-flex items-center justify-center absolute end-0.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        <label htmlFor={statusSelectId} className="sr-only">
          {t('ui.status_1b84b5c')}
        </label>
        <select
          id={statusSelectId}
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value as AffiliatePayoutStatusFilter)}
          className={`${inputClass} cursor-pointer`}
          data-testid="affiliates_payout_history-status-select"
        >
          <option value={SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER}>{t('ui.all_status_f0e0a01')}</option>
          <option value={SUPERADMIN_AFFILIATE_PAYOUT_STATUS_CODES.COMPLETED}>{t('ui.completed_75e218a')}</option>
          <option value={SUPERADMIN_AFFILIATE_PAYOUT_STATUS_CODES.PENDING}>{t('ui.pending_6d3d6c6')}</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="min-h-11 text-xs text-danger-text font-semibold px-3 py-2 rounded-xl border border-danger-text bg-danger-bg hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('ui.clear_all')}
          </button>
        )}
      </div>

      <div className="overflow-x-auto flex-1">
        <table className={MOBILE_CARD_TABLE_CLASSES}>
          <thead className="sticky top-0 z-10 bg-floating border-b border-border shadow-card">
            <tr data-testid="superadmin_affiliates-superadmin-affiliates-payout-history-payout-history-action-1">
              <th
                scope="col"
                className="md:sticky md:start-0 z-10 bg-floating border-b md:border-e border-border px-4 py-4 text-xs font-semibold text-text-secondary uppercase tracking-wider text-start w-32"
              >
                {t('ui.date_ba31778')}
              </th>
              <th scope="col" className={thClass}>{t('ui.affiliate_774d70b')}</th>
              <th scope="col" className={thClass}>{t('ui.amount_f1d432d')}</th>
              <th scope="col" className={thClass}>{t('ui.method_dfe267c')}</th>
              <th scope="col" className={thClass}>{t('ui.ref_id_c0feb73')}</th>
              <th scope="col" className="w-28 px-4 py-4 text-xs font-semibold text-text-secondary uppercase tracking-wider text-start">
                {t('ui.status_1b84b5c')}
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {isPending && (
              <tr>
                <td colSpan={TABLE_COLUMN_COUNT} className="p-8 text-center">
                  <div
                    className="flex min-h-32 items-center justify-center gap-2 text-text-secondary"
                    aria-busy="true"
                    data-testid="superadmin_affiliates-payout-history-loading-state"
                  >
                    <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
                    {t('ui.loading_payout_history_8f6ea03')}
                  </div>
                </td>
              </tr>
            )}

            {!isPending && isError && (
              <tr>
                <td colSpan={TABLE_COLUMN_COUNT} className="p-6">
                  <div
                    role="alert"
                    className="rounded-xl border border-danger-text bg-danger-bg p-5 text-sm text-danger-text flex flex-col items-center gap-3 text-center"
                    data-testid="superadmin_affiliates-superadmin-affiliates-payout-history-affiliates-payout-history-history"
                  >
                    <p>{t('ui.unable_to_load_payout_history_113f9d3')}</p>
                    <button
                      type="button"
                      onClick={onRetry}
                      className="min-h-11 inline-flex items-center justify-center gap-2 rounded-lg border border-danger-text bg-card hover:bg-surface-hover px-4 py-2 text-sm font-semibold text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base cursor-pointer"
                      data-testid="superadmin_affiliates-superadmin-affiliates-payout-history-affiliates-payout-history-retry"
                    >
                      <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
                      {t('ui.retry_0f25598')}
                    </button>
                  </div>
                </td>
              </tr>
            )}

            {!isPending && !isError && payouts.length === 0 && (
              <tr>
                <td colSpan={TABLE_COLUMN_COUNT} data-mobile-label={t('ui.affiliate_774d70b')}>
                  <SuperadminAffiliatesPayoutHistoryEmptyState
                    hasActiveFilters={hasActiveFilters}
                    onClearFilters={onClearFilters}
                  />
                </td>
              </tr>
            )}

            {!isPending &&
              !isError &&
              payouts.map((payout: AffiliatePayoutRecord) => (
                <SuperadminAffiliatesPayoutHistoryTableRow key={payout.id} payout={payout} />
              ))}
          </tbody>
        </table>
      </div>

      {!isPending && !isError && totalRecords > 0 && (
        <div className="border-t border-border px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-card">
          <p className="text-xs text-text-secondary" aria-live="polite">
            {t('ui.pagination_summary', {
              start: formatCount(startRow),
              end: formatCount(endRow),
              total: formatCount(totalRecords),
            })}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor={pageSizeSelectId} className="text-xs font-medium text-text-secondary">
                {t('ui.rows_per_page')}
              </label>
              <select
                id={pageSizeSelectId}
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="min-h-11 rounded-xl border border-border-input bg-input px-3 py-1.5 text-xs text-text-primary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                {SUPERADMIN_AFFILIATE_PAYOUT_PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {formatCount(size)}
                  </option>
                ))}
              </select>
            </div>
            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={onPageChange} />
          </div>
        </div>
      )}
    </div>
  );
}
