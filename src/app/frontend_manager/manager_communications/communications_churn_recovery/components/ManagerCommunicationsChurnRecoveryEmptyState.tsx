// RESPONSIBILITY: Renders ManagerCommunicationsChurnRecoveryEmptyState for true-empty retention wins and filtered-empty recovery.
'use client';
import { RotateCcw, SearchX, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface ManagerCommunicationsChurnRecoveryEmptyStateProps {
  isFiltered?: boolean;
  onResetFilters?: () => void;
}

/** @description Empty state for Churn Recovery — distinguishes positive zero-churn state from filtered empty results with Clear Filters action. */
export default function ManagerCommunicationsCampaignsChurnRecoveryEmptyState({
  isFiltered = false,
  onResetFilters,
}: ManagerCommunicationsChurnRecoveryEmptyStateProps) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');

  if (isFiltered) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <div
          data-testid="manager_communications-manager-churn-recovery-filtered-empty"
          className="w-16 h-16 rounded-full bg-info-bg flex items-center justify-center mb-4"
        >
          <SearchX size={20} strokeWidth={2} className="text-info-text" aria-hidden="true" />
        </div>
        <h3 className="text-base font-semibold text-text-primary">{t('COPY_CHURN_FILTERED_EMPTY_TITLE')}</h3>
        <p className="text-sm text-text-secondary mt-1 max-w-xs">{t('COPY_CHURN_FILTERED_EMPTY_DESC')}</p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            data-testid="manager_communications-manager-churn-recovery-clear-filters"
            className="mt-4 min-h-11 min-w-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-input text-sm font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
            {t('COPY_CLEAR_FILTERS')}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
      <div
        data-testid="manager_communications-manager-churn-recovery-status"
        className="w-16 h-16 rounded-full bg-success-bg flex items-center justify-center mb-4"
      >
        <ShieldCheck size={20} strokeWidth={2} className="text-success-text" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-text-primary">{t('COPY_NO_LOST_MEMBERS')}</h3>
      <p className="text-sm text-text-secondary mt-1 max-w-xs">{t('COPY_GREAT_RETENTION_NO_EXITED_MEMBERS_FOUND_BRANCH_KEEP_UP')}</p>
    </div>
  );
}
