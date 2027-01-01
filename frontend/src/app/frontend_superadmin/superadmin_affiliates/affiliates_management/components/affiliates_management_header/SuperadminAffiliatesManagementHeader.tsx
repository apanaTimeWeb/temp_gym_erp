// RESPONSIBILITY: Presentational header and URL-filter controls for Affiliates Management; delegates changes via props.
'use client';

import { Plus, Search, Users, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import {
  SUPERADMIN_AFFILIATE_ALL_FILTER,
  SUPERADMIN_AFFILIATE_STATUS_CODES,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/constants/superadmin_affiliates_management.constants';

import type { AffiliateStatusFilter } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management.types';
import type { SuperadminAffiliatesHeaderProps } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management_header.types';

/**
 * @description Renders page title, primary Add Affiliate trigger, and debounced search/status/date filter bar.
 * @dependencies Uses semantic CSS theme tokens and next-intl translations only.
 * @edge-case Stacks filter inputs cleanly down to 320px viewports with 44px minimum touch targets.
 */
export default function SuperadminAffiliatesManagementHeader({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onAddClick,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
}: SuperadminAffiliatesHeaderProps) {
  const t = useTranslations('superadmin_affiliates');
  const isFiltered = Boolean(
    searchQuery || (statusFilter && statusFilter !== SUPERADMIN_AFFILIATE_ALL_FILTER) || startDate || endDate,
  );

  const inputClass =
    'min-h-11 px-3 py-2 bg-input border border-border-input rounded-xl text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base';

  return (
    <div className="flex flex-col gap-4 min-w-0">
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-page-title font-bold text-text-primary flex items-center gap-2.5">
            <span
              className="p-2 rounded-xl border border-border bg-primary-subtle text-primary-text shrink-0"
              aria-hidden="true"
            >
              <Users size={18} strokeWidth={2} />
            </span>
            <span className="break-words">{t('ui.affiliate_partners_65a0501')}</span>
          </h1>
          <p className="text-sm text-text-secondary mt-1 break-words">
            {t('ui.manage_partners_and_resellers_referring_tenants__0b6be03')}
          </p>
        </div>
        <button
          type="button"
          onClick={onAddClick}
          className="min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary font-semibold rounded-xl shadow-card motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 text-sm self-start md:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page shrink-0 cursor-pointer"
          data-testid="superadmin_affiliates-superadmin-affiliates-header-affiliates-header-add-1"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('ui.add_affiliate_bc5a606')}</span>
        </button>
      </section>

      <div className="rounded-2xl border border-border bg-card p-4 shadow-card flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
        <div className="relative flex-1 min-w-48 sm:max-w-xs">
          <label htmlFor="superadmin_affiliates-search" className="sr-only">
            {t('ui.search_affiliates_6fda39b')}
          </label>
          <Search
            size={18}
            strokeWidth={2}
            className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="superadmin_affiliates-search"
            type="text"
            placeholder={t('ui.search_affiliates_6fda39b')}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className={`${inputClass} ps-10 pe-11 w-full`}
            data-testid="superadmin_affiliates-superadmin-affiliates-header-affiliates-header-filter-1"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="min-w-11 min-h-11 inline-flex items-center justify-center absolute end-0.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              aria-label={t('ui.clear_search')}
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        <label htmlFor="superadmin_affiliates-status-filter" className="sr-only">
          {t('ui.status_1b84b5c')}
        </label>
        <select
          id="superadmin_affiliates-status-filter"
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value as AffiliateStatusFilter)}
          className={inputClass}
          data-testid="superadmin_affiliates-superadmin-affiliates-header-affiliates-header-status-1"
        >
          <option
            value={SUPERADMIN_AFFILIATE_ALL_FILTER}
            data-testid="superadmin_affiliates-superadmin-affiliates-header-superadmin_affiliates-header-action-1"
          >
            {t('ui.all_status_f0e0a01')}
          </option>
          <option
            value={SUPERADMIN_AFFILIATE_STATUS_CODES.ACTIVE}
            data-testid="superadmin_affiliates-superadmin-affiliates-header-superadmin_affiliates-header-action-2"
          >
            {t('ui.active_618bcfe')}
          </option>
          <option
            value={SUPERADMIN_AFFILIATE_STATUS_CODES.INACTIVE}
            data-testid="superadmin_affiliates-superadmin-affiliates-header-superadmin_affiliates-header-action-3"
          >
            {t('ui.inactive_74795a1')}
          </option>
        </select>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-text-secondary font-medium whitespace-nowrap" htmlFor="aff-start-date">
            {t('ui.from_4251891')}
          </label>
          <input
            id="aff-start-date"
            type="date"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
            className={inputClass}
            aria-label={t('ui.commission_period_start_date_bec883a')}
            data-testid="superadmin_affiliates-superadmin-affiliates-header-affiliates-header-start-1"
          />
          <label className="text-xs text-text-secondary font-medium whitespace-nowrap" htmlFor="aff-end-date">
            {t('ui.to_d9875bc')}
          </label>
          <input
            id="aff-end-date"
            type="date"
            value={endDate}
            onChange={(e) => onEndDateChange(e.target.value)}
            className={inputClass}
            aria-label={t('ui.commission_period_end_date_66fcfa4')}
            data-testid="superadmin_affiliates-superadmin-affiliates-header-affiliates-header-control-1"
          />
        </div>

        {isFiltered && (
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onStatusFilterChange(SUPERADMIN_AFFILIATE_ALL_FILTER);
              onStartDateChange('');
              onEndDateChange('');
            }}
            className="min-h-11 text-xs text-danger-text font-semibold px-3 py-2 rounded-xl border border-danger-text bg-danger-bg hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('ui.clear_all')}
          </button>
        )}
      </div>
    </div>
  );
}
