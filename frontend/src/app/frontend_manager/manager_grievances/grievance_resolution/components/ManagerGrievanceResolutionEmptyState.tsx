// RESPONSIBILITY: Presents the grievance resolution zero-result state without owning ticket filtering or resolution actions.
'use client';
import { CheckCircle, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { ManagerGrievanceResolutionEmptyStateProps } from '@/app/frontend_manager/manager_grievances/grievance_resolution/types/manager_grievance_resolution_content.types';

/** @description Accessible empty state when no grievance tickets match the current view. */
export default function ManagerGrievanceResolutionEmptyState({ hasActiveFilters = false, onClearFilters }: ManagerGrievanceResolutionEmptyStateProps) {
  const t = useTranslations('MANAGER_GRIEVANCE_RESOLUTION');
  return (
    <div data-testid="manager_grievance-manager-grievance-content-status-empty" role="status" aria-live="polite" className="py-20 text-center flex flex-col items-center">
      <div className="w-16 h-16 bg-success-bg rounded-full flex items-center justify-center mb-4"><CheckCircle size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" /></div>
      <h3 className="text-lg font-bold text-text-primary">{t('COPY_NO_COMPLAINTS_FOUND')}</h3>
      <p className="text-text-secondary text-sm mt-1">{t('COPY_TRY_CLEARING_SEARCH_LOG_NEW_COMPLAINT')}</p>
      {hasActiveFilters && onClearFilters && (
        <button
          type="button"
          data-testid="manager_grievance-empty-clear-filters"
          onClick={onClearFilters}
          className="mt-4 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border-input px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
        >
          <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('COPY_CLEAR_FILTERS')}</span>
        </button>
      )}
    </div>
  );
}
