// RESPONSIBILITY: Presents the notifications inbox zero-result state distinguishing true-empty from filtered-empty with Clear Filters.
'use client';
import { Bell, RotateCcw, SearchX } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface ManagerNotificationsInboxEmptyStateProps {
  isFiltered?: boolean;
  onResetFilters?: () => void;
}

/** @description Accessible empty state for an inbox with zero items or zero filter matches. */
export default function ManagerNotificationsInboxEmptyState({
  isFiltered = false,
  onResetFilters,
}: ManagerNotificationsInboxEmptyStateProps) {
  const t = useTranslations('MANAGER_NOTIFICATIONS_INBOX');

  if (isFiltered) {
    return (
      <div data-testid="manager-notifications-inbox-empty-state" role="status" aria-live="polite" className="py-16 px-4 text-center space-y-2">
        <SearchX size={20} strokeWidth={2} className="mx-auto text-info-text" aria-hidden="true" />
        <p className="text-sm text-text-primary font-semibold">{t('COPY_FILTERED_EMPTY_TITLE')}</p>
        <p className="text-xs text-text-secondary">{t('COPY_FILTERED_EMPTY_DESC')}</p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            data-testid="manager-notifications-inbox-clear-filters"
            className="mt-3 min-h-11 min-w-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-input text-sm font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
            {t('COPY_CLEAR_FILTERS')}
          </button>
        )}
      </div>
    );
  }

  return (
    <div data-testid="manager-notifications-inbox-empty-state" role="status" aria-live="polite" className="py-16 px-4 text-center space-y-2">
      <Bell size={18} strokeWidth={2} className="mx-auto text-text-secondary" aria-hidden="true" />
      <p className="text-sm text-text-secondary font-medium">{t('COPY_NO_NOTIFICATIONS_FOUND')}</p>
    </div>
  );
}
