// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
'use client';
import { useEffect, useState } from 'react';

import { Plus, RotateCcw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerGrievanceResolutionContent from '@/app/frontend_manager/manager_grievances/grievance_resolution/components/ManagerGrievanceResolutionContent';
import { ManagerGrievanceResolutionSectionBoundary } from '@/app/frontend_manager/manager_grievances/grievance_resolution/components/ManagerGrievanceResolutionSectionBoundary';
import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';
import { ManagerGrievanceResolutionLogComplaintModal } from '@/app/frontend_manager/manager_grievances/grievance_resolution/components/ManagerGrievanceResolutionLogComplaintModal';
import { GRIEVANCE_CATEGORIES, GRIEVANCE_DATE_FILTER_OPTIONS, GRIEVANCE_STATUS_FILTER_OPTIONS } from '@/app/frontend_manager/manager_grievances/grievance_resolution/constants/manager_grievance_resolution.constants';
import { useManagerGrievanceResolutionLogic } from '@/app/frontend_manager/manager_grievances/grievance_resolution/hooks/useManagerGrievanceResolutionLogic';
import { useManagerGrievanceResolutionResolution } from '@/app/frontend_manager/manager_grievances/grievance_resolution/hooks/useManagerGrievanceResolutionResolution';

/**
 * @description Orchestrates the grievance route shell, search and filter state, create-modal lifecycle, and feature hooks.
 * @dependencies Uses only the grievance feature hooks plus the module-owned content/modal components.
 * @edge-case Preserves the create flow while resolution draft protection and retry/empty/error behavior remain inside the documented hook/content boundary.
 */
export default function ManagerGrievanceResolutionMain() {
  const t = useTranslations('MANAGER_GRIEVANCE_RESOLUTION');
  const { tickets, search, setSearch, status, setStatus, category, setCategory, date, setDate, isPending, isError, error, reload, createTicket, resolveTicket, createError, resolveError, clearCreateError, clearResolveError, hasActiveFilters, clearFilters, isResolving } = useManagerGrievanceResolutionLogic();
  const resolution = useManagerGrievanceResolutionResolution({ resolveTicket, isResolving });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchInput, setSearchInput] = useState(search);
  const [prevUrlSearch, setPrevUrlSearch] = useState(search);
  if (search !== prevUrlSearch) {
    setPrevUrlSearch(search);
    setSearchInput(search);
  }
  // Effect dependency audit: debounces URL search query updates by 300ms when local input changes; omits unstable router identity beyond setSearch.
  useEffect(() => {
    if (searchInput === search) return;
    const timer = setTimeout(() => { setSearch(searchInput); }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, search, setSearch]);

  const statusOptions = GRIEVANCE_STATUS_FILTER_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }));
  const categoryOptions = [
    { value: 'ALL', label: t('COPY_CATEGORY_ALL') },
    ...GRIEVANCE_CATEGORIES.map((option) => ({
      value: option.value,
      label: t(option.labelKey),
    })),
  ];
  const dateOptions = GRIEVANCE_DATE_FILTER_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }));

  return (
    <div className="min-h-full pb-10">
      <div className="p-4 sm:p-6 space-y-5">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
          <h1 className="relative text-page-title font-extrabold text-text-primary">{t("COPY_GRIEVANCES")}</h1>
          <button
            data-testid="manager_grievance-managergrievancemain-button-log-complaint"
            type="button"
            onClick={() => { clearCreateError(); setIsModalOpen(true); }}
            className="relative inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover shadow-button motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer w-full sm:w-auto shrink-0"
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            {t("COPY_LOG_COMPLAINT")}
          </button>
        </div>

        <div className="relative z-10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-card p-4 rounded-2xl border border-border shadow-card flex-wrap">
          <div className="relative flex-1 min-w-0">
            <Search size={18} strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <label htmlFor="manager-grievance-search" className="sr-only">{t("COPY_SEARCH_COMPLAINTS")}</label>
            <input
              className="w-full min-h-11 ps-10 pe-11 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              data-testid="manager_grievance-manager-grievance-main-manager-grievance-search"
              id="manager-grievance-search"
              type="text"
              placeholder={t("COPY_SEARCH_MEMBER_NAME_ISSUE")}
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
            {searchInput ? (
              <button
                type="button"
                aria-label={t('COPY_CLEAR_SEARCH')}
                data-testid="manager_grievance-clear-search"
                onClick={() => { setSearchInput(''); setSearch(''); }}
                className="absolute end-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                <X size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <div className="w-full sm:w-44">
            <ManagerSearchableDropdown
              dataTestId="manager_grievance-status-filter"
              value={status}
              onChange={(val) => setStatus(String(val))}
              options={statusOptions}
              placeholder={t('COPY_STATUS_PLACEHOLDER')}
              ariaLabel={t('COPY_STATUS_FILTER_LABEL')}
            />
          </div>
          <div className="w-full sm:w-48">
            <ManagerSearchableDropdown
              dataTestId="manager_grievance-category-filter"
              value={category}
              onChange={(val) => setCategory(String(val))}
              options={categoryOptions}
              placeholder={t('COPY_CATEGORY_PLACEHOLDER')}
              ariaLabel={t('COPY_CATEGORY_FILTER_LABEL')}
            />
          </div>
          <div className="w-full sm:w-40">
            <ManagerSearchableDropdown
              dataTestId="manager_grievance-date-filter"
              value={date}
              onChange={(val) => setDate(String(val))}
              options={dateOptions}
              placeholder={t('COPY_DATE_PLACEHOLDER')}
              ariaLabel={t('COPY_DATE_FILTER_LABEL')}
            />
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              data-testid="manager_grievance-clear-filters"
              onClick={() => { setSearchInput(''); clearFilters(); }}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-border-input px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer w-full sm:w-auto shrink-0"
            >
              <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('COPY_CLEAR_FILTERS')}</span>
            </button>
          )}
        </div>

        <ManagerGrievanceResolutionSectionBoundary
          sectionName="list"
          fallbackTitle={t('COPY_WE_COULD_NOT_LOAD_GRIEVANCES_RIGHT_NOW')}
          retryLabel={t('COPY_RETRY')}
        >
          <ManagerGrievanceResolutionContent
            tickets={tickets}
            isPending={isPending}
            isError={isError}
            error={error}
            reload={reload}
            isResolving={isResolving}
            resolvingTicketId={resolution.resolvingTicketId}
            resolutionNote={resolution.resolutionNote}
            setResolutionNote={resolution.setResolutionNote}
            startResolution={(ticketId) => { clearResolveError(); resolution.startResolution(ticketId); }}
            cancelResolution={() => { clearResolveError(); resolution.cancelResolution(); }}
            submitResolution={resolution.submitResolution}
            resolveError={resolveError}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={() => { setSearchInput(''); clearFilters(); }}
          />
        </ManagerGrievanceResolutionSectionBoundary>
      </div>
      {isModalOpen && (
        <ManagerGrievanceResolutionLogComplaintModal
          onClose={() => { clearCreateError(); setIsModalOpen(false); }}
          onSubmit={createTicket}
          submitError={createError}
        />
      )}
    </div>
  );
}
