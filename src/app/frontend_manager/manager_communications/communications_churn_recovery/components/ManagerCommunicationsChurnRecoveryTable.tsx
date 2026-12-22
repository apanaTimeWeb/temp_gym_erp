// RESPONSIBILITY: Renders ManagerCommunicationsChurnRecoveryTable's feature UI with debounced search, reason filtering, clear-filters recovery, and responsive card-stack layout.
'use client';

import { useEffect, useState } from 'react';

import { Search, ChevronLeft, ChevronRight, AlertTriangle, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import ManagerCommunicationsCampaignsChurnRecoveryEmptyState from '@/app/frontend_manager/manager_communications/communications_churn_recovery/components/ManagerCommunicationsChurnRecoveryEmptyState';
import ManagerCommunicationsCampaignsChurnRecoveryTableRow from '@/app/frontend_manager/manager_communications/communications_churn_recovery/components/ManagerCommunicationsChurnRecoveryTableRow';
import { ManagerCommunicationsCampaignsMaskSensitiveData } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/utils/ManagerCommunicationsChurnRecoveryFormatters';
import { CANCELLATIONS_REASON_OPTIONS, CANCELLATIONS_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/constants/manager_communications_campaigns_shared.constants';
import { MANAGER_CHURN_RECOVERY_TABLE_HEADER_KEYS } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/constants/manager_communications_campaigns_table.constants';
import type { ManagerCommunicationsCampaignsChurnRecoveryTableProps } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/types/manager_communications_campaigns_churn_recovery_table.types';

const TABLE_COLUMN_COUNT = 7;
const SKELETON_ROW_COUNT = 5;
const SEARCH_DEBOUNCE_MS = 300;

function maskPhone(phone: string): string {
  return ManagerCommunicationsCampaignsMaskSensitiveData(phone, 'phone');
}

/** @description Renders the churned-members table with skeleton loading, isolated error retry, true-empty vs filtered-empty states, and responsive card-stack layout. */
export default function ManagerCommunicationsCampaignsChurnRecoveryTable({
  members,
  allFilteredCount,
  totalMembersCount = 0,
  hasActiveFilters = false,
  isPending,
  isError,
  errorMessage,
  churnSearch,
  onSearchChange,
  churnReasonFilter,
  onReasonFilterChange,
  onResetFilters,
  currentPage,
  totalPages,
  onPageChange,
  onOpenComposer,
  onRetry,
}: ManagerCommunicationsCampaignsChurnRecoveryTableProps) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const headers = MANAGER_CHURN_RECOVERY_TABLE_HEADER_KEYS.map((key) => t(key));
  const [prevSearch, setPrevSearch] = useState(churnSearch);
  const [localSearch, setLocalSearch] = useState(churnSearch);

  if (churnSearch !== prevSearch) {
    setPrevSearch(churnSearch);
    setLocalSearch(churnSearch);
  }

  // EFFECT: Debounce search commits by 300ms and cancel pending timers immediately when localSearch resets to churnSearch (e.g. Clear Filters).
  useEffect(() => {
    if (localSearch === churnSearch) return undefined;
    const timer = window.setTimeout(() => {
      onSearchChange(localSearch);
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [churnSearch, localSearch, onSearchChange]);

  const startEntry = allFilteredCount === 0 ? 0 : (currentPage - 1) * CANCELLATIONS_ITEMS_PER_PAGE + 1;
  const endEntry = Math.min(currentPage * CANCELLATIONS_ITEMS_PER_PAGE, allFilteredCount);
  const isFilteredEmpty = (hasActiveFilters || totalMembersCount > 0) && members.length === 0;

  const renderTableBody = () => {
    if (isPending) {
      return Array.from({ length: SKELETON_ROW_COUNT }).map((_, i) => (
        <tr key={`churn-skeleton-${i}`} className="border-b border-border">
          {headers.map((headerLabel, hIdx) => (
            <td key={headerLabel} className={`px-4 py-3 ${hIdx === 0 ? 'sticky start-0 z-10 bg-card border-e border-border' : ''}`}>
              <div className="h-4 w-3/4 bg-skeleton-base rounded motion-safe:animate-pulse" />
            </td>
          ))}
        </tr>
      ));
    }

    if (isError) {
      return (
        <tr>
          <td colSpan={TABLE_COLUMN_COUNT} className="py-12 px-4 text-center">
            <div className="inline-flex flex-col items-center gap-3" role="alert">
              <AlertTriangle size={20} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
              <p className="text-danger-text text-sm font-medium">{errorMessage || t('TEXT_GENERIC_ERROR')}</p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="min-h-11 min-w-11 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                >
                  {t('COPY_RETRY')}
                </button>
              )}
            </div>
          </td>
        </tr>
      );
    }

    if (members.length === 0) {
      return (
        <tr>
          <td colSpan={TABLE_COLUMN_COUNT}>
            <ManagerCommunicationsCampaignsChurnRecoveryEmptyState
              isFiltered={isFilteredEmpty}
              onResetFilters={isFilteredEmpty ? onResetFilters : undefined}
            />
          </td>
        </tr>
      );
    }

    return members.map((member) => (
      <ManagerCommunicationsCampaignsChurnRecoveryTableRow
        data-testid={`manager_communications-managercommunicationschurnrecoverytable-row-${member.memberId}`}
        key={member.memberId}
        member={member}
        onOpenComposer={onOpenComposer}
        maskPhone={maskPhone}
      />
    ));
  };

  return (
    <div className="relative bg-card border border-border rounded-2xl shadow-card overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
      <div className="p-4 border-b border-border bg-surface-highlight flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
          <input
            className="w-full ps-9 pe-11 py-2 text-sm bg-input border border-border rounded-xl text-text-primary placeholder:text-text-secondary min-h-11 motion-safe:transition-colors motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            data-testid="manager_communications-manager-churn-recovery-input-text"
            type="text"
            placeholder={t('COPY_SEARCH_NAME')}
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            aria-label={t('COPY_SEARCH_CHURNED_MEMBERS')}
          />
          {localSearch.length > 0 && (
            <button
              type="button"
              onClick={() => { setLocalSearch(''); onSearchChange(''); }}
              aria-label={t('COPY_CLEAR_SEARCH')}
              className="absolute end-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl text-text-secondary hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <X size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {CANCELLATIONS_REASON_OPTIONS.map((opt, mapIndex) => (
            <button
              className={`min-h-11 min-w-11 px-3 py-2 rounded-xl text-xs font-medium motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
                churnReasonFilter === opt.value
                  ? 'bg-primary text-on-primary'
                  : 'bg-input border border-border text-text-secondary hover:text-primary-text hover:bg-surface-hover'
              }`}
              data-testid={`manager_communications-communications-managerchurnrecoverytable-button-primary-${mapIndex}`}
              key={opt.value}
              type="button"
              onClick={() => onReasonFilterChange(opt.value)}
              aria-pressed={churnReasonFilter === opt.value}
            >
              {t(opt.labelKey)}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-160 overflow-auto" role="region" tabIndex={0} aria-label={t('COPY_CHURNED_MEMBERS_TABLE')}>
        <ManagerInfrastructureResponsiveTable labels={headers}>
          <table data-testid="manager_communications-managercommunicationschurnrecoverytable-grid" className="w-full text-start text-sm" aria-label={t('COPY_CHURNED_MEMBERS_TABLE')}>
            <thead>
              <tr className="sticky top-0 z-10 bg-surface-highlight border-b border-border">
                {headers.map((headerLabel, hIdx) => (
                  <th
                    key={headerLabel}
                    scope="col"
                    className={`px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap ${
                      hIdx === 0 ? 'sticky start-0 z-10 bg-surface-highlight border-e border-border' : ''
                    }`}
                  >
                    {headerLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>{renderTableBody()}</tbody>
          </table>
        </ManagerInfrastructureResponsiveTable>
      </div>

      {allFilteredCount > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border">
          <p className="text-xs text-text-secondary" aria-live="polite">
            {t('COPY_CHURN_SHOWING_RANGE', { start: startEntry, end: endEntry, total: allFilteredCount })}
          </p>
          <div className="flex items-center gap-2">
            <button
              className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 rounded-lg border border-border text-text-secondary hover:text-primary-text hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              data-testid="manager_communications-manager-churn-recovery-button-pagination-1"
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1}
              aria-label={t('COPY_PREVIOUS_PAGE')}
            >
              <ChevronLeft size={18} strokeWidth={2} className="rtl:rotate-180" aria-hidden="true" />
            </button>
            <span className="text-xs text-text-primary font-medium px-2">
              {currentPage} / {totalPages}
            </span>
            <button
              className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 rounded-lg border border-border text-text-secondary hover:text-primary-text hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              data-testid="manager_communications-manager-churn-recovery-button-pagination-2"
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
              aria-label={t('COPY_NEXT_PAGE')}
            >
              <ChevronRight size={18} strokeWidth={2} className="rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
