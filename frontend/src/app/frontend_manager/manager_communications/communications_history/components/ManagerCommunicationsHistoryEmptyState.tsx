// RESPONSIBILITY: Presents the communications history zero-result state with optional Clear Filters recovery.
'use client';
import { MessageCircle, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface ManagerCommunicationsHistoryEmptyStateProps {
  isFiltered?: boolean;
  onResetFilters?: () => void;
}

/** @description Accessible empty state distinguishing no campaigns yet from filtered zero-match states. */
export default function ManagerCommunicationsHistoryEmptyState({
  isFiltered = false,
  onResetFilters,
}: ManagerCommunicationsHistoryEmptyStateProps) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  return (
    <div data-testid="manager-communications-history-empty-state" role="status" aria-live="polite" className="bg-card border border-border rounded-xl p-12 flex flex-col items-center gap-3 text-center">
      <div className="w-12 h-12 rounded-full bg-primary-subtle flex items-center justify-center">
        <MessageCircle size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
      </div>
      <p className="text-base font-semibold text-text-primary">{t(isFiltered ? 'COPY_NO_CAMPAIGNS_MATCH_FILTERS' : 'COPY_NO_CAMPAIGNS_YET')}</p>
      <p className="text-sm text-text-secondary">{isFiltered ? t('COPY_ADJUST_SEARCH_OR_CHANNEL_FILTER') : t('COPY_SEND_FIRST_CAMPAIGN_USING_COMPOSE_TAB')}</p>
      {isFiltered && onResetFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          data-testid="manager-communications-history-clear-filters"
          className="mt-2 min-h-11 min-w-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-input text-sm font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
          {t('COPY_HISTORY_CLEAR_FILTERS')}
        </button>
      )}
    </div>
  );
}
