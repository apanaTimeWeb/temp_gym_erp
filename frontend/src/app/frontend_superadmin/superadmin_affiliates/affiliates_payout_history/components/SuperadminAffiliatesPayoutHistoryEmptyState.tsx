// RESPONSIBILITY: Dedicated empty state for the Affiliates Payout History table.
'use client';

import { History, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

/**
 * @description Renders accessible empty state when no payout records match filters or ledger is empty.
 * @dependencies Uses semantic design tokens and next-intl translations.
 * @edge-case Shows Clear Filters reset action when search/status filters are active.
 */
export default function SuperadminAffiliatesPayoutHistoryEmptyState({
  hasActiveFilters,
  onClearFilters,
}: {
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}) {
  const t = useTranslations('superadmin_affiliates');
  return (
    <div
      className="flex flex-col items-center justify-center py-12 px-4 text-center"
      data-testid="affiliates_payout_history-empty-state"
    >
      <div className="w-16 h-16 rounded-full bg-floating border border-border flex items-center justify-center mb-4">
        <History size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-text-primary">{t('ui.no_payout_history_available_b5c8805')}</h3>
      {hasActiveFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="min-h-11 mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card hover:bg-surface-hover px-4 py-2 text-sm font-medium text-text-primary motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
        >
          <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          {t('ui.clear_all')}
        </button>
      )}
    </div>
  );
}
