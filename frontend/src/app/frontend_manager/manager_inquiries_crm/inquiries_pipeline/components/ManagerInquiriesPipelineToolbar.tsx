// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
'use client';

import { RefreshCw, Plus, MessageCircle, Mail, RotateCcw, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/constants/manager_inquiries_pipeline.constants';
import { INQUIRIES_STATUS_LABEL_KEYS } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/constants/manager_inquiries_pipeline_shared.constants';
import { useManagerInquiriesPipelineLogic } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineLogic';

/** @description Renders the inquiries search, filter dropdowns, custom date validation, bulk messaging, and add triggers. */
export default function ManagerInquiriesPipelineToolbar() {
  const t = useTranslations('MANAGER_INQUIRIES_PIPELINE');

  const { inquiries, search, setSearch, statusFilter, setStatusFilter, dateFilter, setDateFilter, startDate, endDate, setStartDate, setEndDate, hasActiveFilters, clearFilters, openAdd, openBulkMsg, refresh } = useManagerInquiriesPipelineLogic();

  const hasLeads = inquiries.length > 0;
  const hasInvalidDateOrder = Boolean(dateFilter === 'custom' && startDate && endDate && startDate > endDate);

  return (
    <div className="relative z-10 bg-card rounded-2xl shadow-card border border-border p-4 flex flex-col xl:flex-row gap-3 items-stretch xl:items-center justify-between">
      <div className="relative w-full xl:max-w-xs">
        <input
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 border border-border-input rounded-xl ps-4 pe-11 py-2.5 text-sm w-full bg-input text-text-primary placeholder:text-text-secondary"
          data-testid="manager_inquiries-manager-inquiries-toolbar-input-value"
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("COPY_SEARCH_NAME_PHONE")}
          aria-label={t("COPY_SEARCH_NAME_PHONE")}
        />
        {search ? (
          <button
            type="button"
            onClick={() => setSearch('')}
            aria-label={t('COPY_CLEAR_SEARCH')}
            data-testid="manager_inquiries-clear-search"
            className="absolute end-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2.5 w-full xl:w-auto items-center justify-start xl:justify-end">
        <div className="w-full sm:w-48">
          <ManagerSearchableDropdown
            dataTestId="manager_inquiries-managerinquiriestoolbar-managersearchabledropdown-1"
            ariaLabel={t('COPY_STATUS_FILTER_LABEL')}
            value={statusFilter}
            onChange={(val) => setStatusFilter(String(val))}
            options={[
              { label: t("COPY_ALL_STATUS"), value: MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES.ALL_FILTER },
              ...Object.entries(INQUIRIES_STATUS_LABEL_KEYS)
                .map(([val, labelKey]) => ({ label: t(labelKey), value: val })),
            ]}
          />
        </div>
        <div className="w-full sm:w-44">
          <ManagerSearchableDropdown
            dataTestId="manager_inquiries-managerinquiriestoolbar-date-filter"
            value={dateFilter}
            onChange={(val) => setDateFilter(String(val))}
            options={[
              { label: t('COPY_DATE_ALL_TIME'), value: 'all' },
              { label: t('COPY_DATE_THIS_MONTH'), value: 'this_month' },
              { label: t('COPY_DATE_LAST_MONTH'), value: 'last_month' },
              { label: t('COPY_DATE_LAST_3_MONTHS'), value: 'last_3_months' },
              { label: t('COPY_DATE_THIS_YEAR'), value: 'this_year' },
              { label: t('COPY_DATE_CUSTOM_RANGE'), value: 'custom' },
            ]}
            placeholder={t('COPY_PERIOD')}
            ariaLabel={t('COPY_DATE_FILTER_LABEL')}
          />
        </div>
        {dateFilter === 'custom' && (
          <div className="flex flex-col gap-1 w-full sm:w-auto">
            <div className={`grid grid-cols-1 sm:grid-cols-2 items-center gap-1.5 border rounded-xl px-3 py-1.5 bg-input text-sm ${hasInvalidDateOrder ? 'border-danger' : 'border-border-input'}`}>
              <input
                type="date"
                value={startDate || ''}
                max={endDate || undefined}
                aria-invalid={hasInvalidDateOrder}
                aria-describedby={hasInvalidDateOrder ? 'manager-inquiries-date-range-error' : undefined}
                onChange={(e) => setStartDate?.(e.target.value)}
                className="min-h-11 bg-transparent text-text-primary text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                aria-label={t('COPY_START_DATE')}
                data-testid="manager_inquiries-toolbar-start-date"
              />
              <input
                type="date"
                value={endDate || ''}
                min={startDate || undefined}
                aria-invalid={hasInvalidDateOrder}
                aria-describedby={hasInvalidDateOrder ? 'manager-inquiries-date-range-error' : undefined}
                onChange={(e) => setEndDate?.(e.target.value)}
                className="min-h-11 bg-transparent text-text-primary text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                aria-label={t('COPY_END_DATE')}
                data-testid="manager_inquiries-toolbar-end-date"
              />
            </div>
            {hasInvalidDateOrder && (
              <p id="manager-inquiries-date-range-error" role="alert" data-testid="manager_inquiries-date-range-error" className="text-xs font-medium text-danger-text">
                {t('TEXT_INVALID_DATE_RANGE')}
              </p>
            )}
          </div>
        )}
        {hasActiveFilters && clearFilters && (
          <button
            type="button"
            onClick={clearFilters}
            data-testid="manager_inquiries-toolbar-clear-filters"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs border border-border-input bg-card hover:bg-surface-hover rounded-xl motion-safe:transition-colors motion-safe:duration-base text-text-secondary hover:text-text-primary font-semibold cursor-pointer"
          >
            <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('COPY_CLEAR_FILTERS')}</span>
          </button>
        )}
        <button
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm border border-border bg-info-bg hover:bg-surface-hover rounded-xl motion-safe:transition-colors text-info-text font-semibold motion-safe:duration-base ease-in-out motion-safe:active:scale-95 cursor-pointer"
          data-testid="manager_inquiries-manager-inquiries-toolbar-button-refresh"
          onClick={() => void refresh()}
          aria-label={t("COPY_REFRESH_INQUIRIES")}
          type="button"
        >
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
        </button>
        <button
          data-testid="manager_inquiries-manager-inquiries-toolbar-button-action-1"
          onClick={() => openBulkMsg('whatsapp')}
          disabled={!hasLeads}
          className="min-h-11 min-w-11 inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-semibold text-on-success rounded-xl bg-success hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed motion-safe:transition-[opacity,transform] motion-safe:duration-base motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none cursor-pointer"
          type="button"
        >
          <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t("COPY_BULK_WHATSAPP")}</span>
          {hasLeads && (
            <span className="px-1.5 py-0.5 text-xs font-bold rounded-full bg-card text-text-primary tabular-nums">
              {inquiries.length}
            </span>
          )}
        </button>
        <button
          data-testid="manager_inquiries-manager-inquiries-toolbar-button-action-2"
          onClick={() => openBulkMsg('email')}
          disabled={!hasLeads}
          className="min-h-11 min-w-11 inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-semibold text-on-info rounded-xl bg-info hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed motion-safe:transition-[opacity,transform] motion-safe:duration-base motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none cursor-pointer"
          type="button"
        >
          <Mail size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t("COPY_BULK_EMAIL")}</span>
        </button>
        <button
          data-testid="manager_inquiries-manager-inquiries-toolbar-add"
          onClick={openAdd}
          className="min-h-11 min-w-11 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-on-primary bg-primary hover:bg-primary-hover rounded-xl shadow-button motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none cursor-pointer"
          type="button"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          {t("COPY_ADD_INQUIRY")}
        </button>
      </div>
    </div>
  );
}
