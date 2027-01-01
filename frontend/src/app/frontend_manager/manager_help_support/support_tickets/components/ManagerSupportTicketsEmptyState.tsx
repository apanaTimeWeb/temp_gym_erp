// RESPONSIBILITY: Renders accessible empty state for support tickets with optional filter reset action.
'use client';
import { LifeBuoy, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { ManagerSupportTicketsEmptyStateProps } from '@/app/frontend_manager/manager_help_support/support_tickets/types/manager_support_tickets.types';

/** @description Dedicated zero-result state for support ticket tables with filter clear affordance. */
export default function ManagerSupportTicketsEmptyState({ hasActiveFilters = false, onClearFilters }: ManagerSupportTicketsEmptyStateProps) {
  const t = useTranslations('MANAGER_SUPPORT_TICKETS');

  return (
    <div data-testid="manager_support-empty-state" role="status" aria-live="polite" className="py-12 px-4 flex flex-col items-center text-center">
      <div className="w-12 h-12 rounded-full bg-input text-text-secondary flex items-center justify-center mb-3">
        <LifeBuoy size={18} strokeWidth={2} aria-hidden="true" />
      </div>
      <p className="text-sm font-semibold text-text-primary">{t('EMPTY_TITLE')}</p>
      <p className="text-xs text-text-secondary mt-1 max-w-md">{t('EMPTY_DESCRIPTION')}</p>
      {hasActiveFilters && onClearFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          data-testid="manager_support-empty-clear-filters"
          className="mt-4 min-h-11 min-w-11 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-input px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('COPY_CLEAR_FILTERS')}</span>
        </button>
      )}
    </div>
  );
}
