// RESPONSIBILITY: Renders the search, category filter, status tabs, and 'Raise Ticket' CTA.
'use client';
import { useEffect, useState } from 'react';
import { Search, X, Plus, LifeBuoy, PhoneCall, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import {
  SUPPORT_HOTLINE_HREF,
  TICKET_CATEGORIES,
  TICKET_CATEGORY_LABEL_KEYS,
  TICKET_FILTER_ALL,
  TICKET_STATUS_FILTER_OPTIONS,
} from '@/app/frontend_manager/manager_help_support/support_tickets/constants/manager_support_tickets.constants';

interface Props {
  search: string;
  setSearch: (s: string) => void;
  statusFilter: string;
  setStatusFilter: (st: string) => void;
  categoryFilter: string;
  setCategoryFilter: (cat: string) => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onOpenCreate: () => void;
}

/** @description Filter bar, debounced search input, hotline link, and raise-ticket trigger. */
export default function ManagerSupportTicketsToolbar({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  categoryFilter,
  setCategoryFilter,
  hasActiveFilters,
  onClearFilters,
  onOpenCreate,
}: Props) {
  const t = useTranslations('MANAGER_SUPPORT_TICKETS');
  const [searchInput, setSearchInput] = useState(search);
  const [prevSearch, setPrevSearch] = useState(search);
  if (search !== prevSearch) {
    setPrevSearch(search);
    setSearchInput(search);
  }
  // Effect dependency audit: debounces ticket search store updates by 300ms when searchInput differs from committed search.
  useEffect(() => {
    if (searchInput === search) return;
    const timeoutId = window.setTimeout(() => setSearch(searchInput), 300);
    return () => window.clearTimeout(timeoutId);
  }, [search, searchInput, setSearch]);

  return (
    <div className="space-y-4" data-testid="manager_support-toolbar">
      {/* Top Banner with Direct Admin Hotline */}
      <div className="relative overflow-hidden p-4 sm:p-5 rounded-2xl bg-card border border-border shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-info" />
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-xl bg-primary text-on-primary shrink-0">
            <LifeBuoy size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-text-primary">{t('SUPPORT_DESK_TITLE')}</h2>
            <p className="text-xs text-text-secondary">{t('SUPPORT_DESK_SUBTITLE')}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={SUPPORT_HOTLINE_HREF}
            className="min-h-11 min-w-11 flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-primary bg-card text-xs font-semibold text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            <PhoneCall size={18} strokeWidth={2} aria-hidden="true" />
            {t('ADMIN_HOTLINE')}
          </a>
          <button
            type="button"
            onClick={onOpenCreate}
            data-testid="manager_support-button-raise-ticket"
            className="min-h-11 min-w-11 flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-xs font-bold text-on-primary shadow-button hover:bg-primary-hover motion-safe:active:scale-95 motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            {t('CREATE_TICKET')}
          </button>
        </div>
      </div>

      {/* Filters and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Tabs */}
          <div
            role="group"
            aria-label={t('STATUS_FILTERS_LABEL')}
            className="flex items-center gap-1 bg-input p-1 rounded-lg text-xs font-semibold overflow-x-auto max-w-full"
          >
            {TICKET_STATUS_FILTER_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={statusFilter === option.value}
                onClick={() => setStatusFilter(option.value)}
                data-testid={`manager_support-filter-${option.value.toLowerCase()}`}
                className={`min-h-11 px-3 py-1.5 rounded-md motion-safe:transition-colors motion-safe:duration-base whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                  statusFilter === option.value
                    ? 'bg-card text-primary-text shadow-card'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {t(option.labelKey)}
              </button>
            ))}
          </div>

          {/* Category Dropdown */}
          <select
            value={categoryFilter}
            aria-label={t('CATEGORY_FILTER_LABEL')}
            onChange={(e) => setCategoryFilter(e.target.value)}
            data-testid="manager_support-select-category"
            className="min-h-11 w-full sm:w-auto rounded-lg border border-border-input bg-input px-3 py-2 text-xs font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <option value={TICKET_FILTER_ALL}>{t('CATEGORY_ALL')}</option>
            {TICKET_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {t(TICKET_CATEGORY_LABEL_KEYS[cat])}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => { setSearchInput(''); onClearFilters(); }}
              data-testid="manager_support-toolbar-clear-filters"
              className="min-h-11 min-w-11 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-input px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('COPY_CLEAR_FILTERS')}</span>
            </button>
          )}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-64">
          <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            aria-label={t('SEARCH_ARIA_LABEL')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t('SEARCH_PLACEHOLDER')}
            data-testid="manager_support-input-search"
            className="min-h-11 w-full ps-9 pe-11 py-2 rounded-lg border border-border-input bg-input text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          {searchInput ? (
            <button
              type="button"
              onClick={() => { setSearchInput(''); setSearch(''); }}
              aria-label={t('COPY_CLEAR_SEARCH')}
              data-testid="manager_support-clear-search"
              className="absolute end-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
